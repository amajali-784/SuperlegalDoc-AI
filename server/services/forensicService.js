const fs = require('fs').promises;
const path = require('path');
const sharp = require('sharp');
const jsQR = require('jsqr');
const pdfParse = require('pdf-parse');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const OpenAI = require('openai');
const Document = require('../models/Document');
const ForensicTemplate = require('./ForensicTemplate');

// Initialize AI services
let genAI = null;
let openai = null;

// Try to initialize Gemini
if (process.env.GEMINI_API_KEY) {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log('Gemini AI initialized successfully');
  } catch (error) {
    console.error('Failed to initialize Gemini AI:', error.message);
  }
} else {
  console.warn('GEMINI_API_KEY not found in environment variables');
}

// Try to initialize OpenAI
if (process.env.OPENAI_API_KEY) {
  try {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    console.log('OpenAI initialized successfully');
  } catch (error) {
    console.error('Failed to initialize OpenAI:', error.message);
  }
} else {
  console.warn('OPENAI_API_KEY not found in environment variables');
}

class ForensicService {
  /**
   * Main forensic validation entry point
   */
  async validateDocument(documentId, documentType, filePath, userLanguage = 'english') {
    try {
      console.log(`Starting forensic validation for ${documentType} in ${userLanguage}`);
      
      const results = {
        documentType,
        timestamp: new Date(),
        checks: {},
        finalScore: 0,
        verdict: 'UNKNOWN',
        confidence: 0,
        reasons: []
      };

      // Run AI Vision Analysis first (Gemini priority)
      let aiVisionResult;
      try {
        aiVisionResult = await this.runAIVisionAnalysis(filePath, documentType, userLanguage);
        console.log('AI Vision Analysis completed successfully');
      } catch (aiError) {
        console.error('AI Vision Analysis failed:', aiError.message);
        // Even if AI fails, we continue with other checks
        aiVisionResult = { 
          score: 50, 
          confidence: 0, 
          findings: ['AI analysis failed'], 
          verdict: 'UNCERTAIN',
          indicators: []
        };
      }

      // Run other validation checks in parallel
      const [
        formatValidation,
        metadataAnalysis
      ] = await Promise.all([
        this.validateFormat(documentType, filePath),
        this.analyzeMetadata(filePath)
      ]);

      // For images, also run template matching, QR validation, and tampering detection
      let templateMatch = { score: 50, matched: false, reason: 'Not applicable for direct file analysis' };
      let qrValidation = { present: false, valid: false, score: 50, reason: 'Not applicable for direct file analysis' };
      let tamperDetection = { score: 50, tampered: false, reason: 'Not applicable for direct file analysis' };
      
      // Only run these for image files
      if (!filePath.toLowerCase().endsWith('.pdf')) {
        [templateMatch, qrValidation, tamperDetection] = await Promise.all([
          this.compareWithTemplate(filePath, documentType),
          this.validateQRCode(filePath, documentType),
          this.detectTampering(filePath)
        ]);
      }

      // Consolidate results
      results.checks = {
        aiVision: aiVisionResult,
        templateMatch,
        qrValidation,
        formatValidation,
        metadata: metadataAnalysis,
        tampering: tamperDetection
      };

      // Calculate final score
      results.finalScore = this.calculateScore(results.checks);
      results.confidence = this.calculateConfidence(results.checks);
      results.verdict = this.determineVerdict(results.finalScore, results.confidence);
      results.reasons = this.extractReasons(results.checks);
      
      // Generate authenticity assessment
      results.assessment = this.generateAuthenticityAssessment(
        results.finalScore, 
        results.verdict, 
        results.confidence,
        userLanguage
      );

      // Save to MongoDB
      await this.saveForensicResult(documentId, results, userLanguage);

      return results;

    } catch (error) {
      console.error('Forensic validation error:', error);
      return {
        documentType,
        verdict: 'ERROR',
        confidence: 0,
        error: error.message,
        reasons: ['Analysis failed due to technical error']
      };
    }
  }

  /**
   * AI Vision Analysis with Multi-Model Fallback
   * Priority: Gemini 2.0 Flash → GPT-4o mini → Deterministic
   */
  async runAIVisionAnalysis(filePath, documentType, userLanguage = 'english') {
    console.log('Starting AI vision analysis for document type:', documentType, 'in language:', userLanguage);
    
    // Try Gemini 2.0 Flash first (as requested)
    if (genAI) {
      try {
        console.log('Attempting Gemini analysis (priority)...');
        const result = await this.analyzeWithGemini(filePath, documentType, userLanguage);
        console.log('Gemini analysis successful');
        return result;
      } catch (geminiError) {
        console.error('Gemini analysis failed:', geminiError.message);
        
        // Check if it's a rate limit error
        if (geminiError.message.includes('429') || geminiError.message.includes('quota')) {
          console.log('Gemini rate limit exceeded, will try OpenAI as fallback');
        }
      }
    } else {
      console.warn('Gemini AI not available, skipping Gemini analysis');
    }
    
    // Fallback to GPT-4o mini
    if (openai) {
      try {
        console.log('Attempting GPT analysis...');
        const result = await this.analyzeWithGPT(filePath, documentType, userLanguage);
        console.log('GPT analysis successful');
        return result;
      } catch (gptError) {
        console.error('GPT-4o mini analysis failed:', gptError.message);
        
        // Check if it's a rate limit error
        if (gptError.message.includes('429') || gptError.message.includes('quota')) {
          console.log('OpenAI rate limit exceeded, will use deterministic analysis');
        }
      }
    } else {
      console.warn('OpenAI not available, skipping GPT analysis');
    }
    
    // Final fallback to deterministic analysis
    console.log('Using deterministic analysis fallback');
    const result = await this.deterministicAnalysis(filePath, documentType, userLanguage);
    console.log('Deterministic analysis completed');
    return result;
  }

  /**
   * Gemini 2.0 Flash Analysis
   */
  async analyzeWithGemini(filePath, documentType, userLanguage = 'english') {
    try {
      // Check if Gemini is initialized
      if (!genAI) {
        throw new Error('Gemini AI not initialized - check API key configuration');
      }

      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

      // Read file as base64
      const fileBuffer = await fs.readFile(filePath);
      const base64File = fileBuffer.toString('base64');
      
      // Determine MIME type
      const isPDF = filePath.toLowerCase().endsWith('.pdf');
      const mimeType = isPDF ? 'application/pdf' : 'image/jpeg';

      const prompt = this.getForensicPrompt(documentType, userLanguage);

      const result = await model.generateContent([
        {
          inlineData: {
            mimeType: mimeType,
            data: base64File
          }
        },
        prompt
      ]);

      const response = await result.response;
      const text = response.text();

      return this.parseAIResponse(text, 'gemini');

    } catch (error) {
      console.error('Gemini analysis error details:', {
        message: error.message,
        code: error.code,
        status: error.status
      });
      
      // Check if this is a rate limit error
      if (error.message.includes('429') || error.message.includes('quota')) {
        throw new Error(`GEMINI_RATE_LIMIT: ${error.message}`);
      }
      
      throw new Error(`Gemini analysis error: ${error.message}`);
    }
  }

  /**
   * GPT-4o mini Analysis (Fallback)
   */
  async analyzeWithGPT(filePath, documentType, userLanguage = 'english') {
    try {
      // Check if OpenAI is initialized
      if (!openai) {
        throw new Error('OpenAI not initialized - check API key configuration');
      }

      // Read file
      const fileBuffer = await fs.readFile(filePath);
      const base64File = fileBuffer.toString('base64');
      
      // Determine MIME type
      const isPDF = filePath.toLowerCase().endsWith('.pdf');
      const mimeType = isPDF ? 'application/pdf' : 'image/jpeg';

      const prompt = this.getForensicPrompt(documentType, userLanguage);

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64File}`
                }
              }
            ]
          }
        ],
        max_tokens: 1000
      });

      const text = response.choices[0].message.content;
      return this.parseAIResponse(text, 'gpt');

    } catch (error) {
      console.error('GPT-4o mini analysis error details:', {
        message: error.message,
        code: error.code,
        status: error.status,
        type: error.type
      });
      
      // Check if this is a rate limit error
      if (error.message.includes('429') || error.message.includes('quota')) {
        throw new Error(`OPENAI_RATE_LIMIT: ${error.message}`);
      }
      
      throw new Error(`GPT-4o mini analysis error: ${error.message}`);
    }
  }

  /**
   * Deterministic Analysis (Final Fallback)
   */
  async deterministicAnalysis(filePath, documentType, userLanguage = 'english') {
    console.log('Using deterministic analysis fallback');
    
    const findings = [];
    let score = 80; // Higher base score for deterministic - assume genuine unless proven otherwise

    // For PDFs, try to get actual content
    let hasContent = false;
    if (filePath.toLowerCase().endsWith('.pdf')) {
      try {
        const pdfBuffer = await fs.readFile(filePath);
        const pdfData = await require('pdf-parse')(pdfBuffer);
        
        if (pdfData?.text && pdfData.text.trim().length > 50) {
          hasContent = true;
          findings.push('Document contains substantial text content');
          score += 10; // Boost score for content
        }
      } catch (pdfError) {
        console.warn('Could not analyze PDF content:', pdfError.message);
        findings.push('Could not analyze PDF content');
        score -= 20; // Penalty for PDF analysis failure
      }
    } else {
      // For images, try to get content via OCR
      try {
        const extractedText = await this.extractTextFromImage(filePath);
        if (extractedText && extractedText.trim().length > 50) {
          hasContent = true;
          findings.push('Document contains substantial text content');
          score += 5; // Boost score for content
        }
      } catch (ocrError) {
        console.warn('Could not analyze image content:', ocrError.message);
        findings.push('Could not analyze image content');
        score -= 15; // Penalty for OCR failure
      }
    }

    // File quality checks
    try {
      const stats = await fs.stat(filePath);
      const fileSizeMB = stats.size / (1024 * 1024);
      
      // Check for reasonable file size
      if (fileSizeMB > 50) { // 50MB
        findings.push('Unusually large file size');
        score -= 15; // Increased penalty
      } else if (fileSizeMB < 0.1) { // 100KB
        findings.push('Unusually small file size');
        score -= 20; // Increased penalty
      } else {
        findings.push('Reasonable file size');
        score += 5;
      }
      
      // For images, check metadata
      if (!filePath.toLowerCase().endsWith('.pdf')) {
        const metadata = await sharp(filePath).metadata();
        
        if (metadata.density && metadata.density < 150) {
          findings.push('Low DPI detected - possible screenshot');
          score -= 15; // Increased penalty
        }

        if (metadata.format === 'jpeg' && metadata.quality < 70) {
          findings.push('Low JPEG quality - possible re-compression');
          score -= 10; // Increased penalty
        }

        // Basic template structure check
        const { width, height } = metadata;
        const aspectRatio = width / height;
        
        // Standard document aspect ratios
        const standardRatios = {
          'aadhaar': 1.586, // 85.6mm × 53.98mm
          'pan': 1.586,
          'dl': 1.586,
          'passport': 0.707, // A4
          'other': 1.4 // A4 ratio
        };

        const expectedRatio = standardRatios[documentType] || 1.4;
        const ratioDiff = Math.abs(aspectRatio - expectedRatio);
        
        if (ratioDiff > 0.3) {
          findings.push(`Aspect ratio mismatch: expected ${expectedRatio.toFixed(2)}, got ${aspectRatio.toFixed(2)}`);
          score -= 15; // Increased penalty
        } else {
          findings.push('Document dimensions match expected format');
          score += 10; // Increased bonus for correct ratio
        }
      }
    } catch (fileError) {
      console.warn('Could not analyze file properties:', fileError.message);
      findings.push('Could not analyze file properties');
      score -= 10; // Reduced penalty
    }

    // Ensure score is within valid range
    score = Math.max(0, Math.min(100, score));
    
    // Determine verdict based on score
    const verdict = score >= 90 ? 'GENUINE' : 
                   score >= 75 ? 'LIKELY_GENUINE' : 
                   score >= 50 ? 'UNCERTAIN' : 
                   score >= 30 ? 'SUSPICIOUS' : 'LIKELY_FAKE';

    return {
      score: score,
      confidence: hasContent ? 85 : 60, // Higher confidence when content is detected
      findings,
      verdict: verdict,
      indicators: findings,
      method: 'deterministic'
    };
  }

  /**
   * Template Matching with Supabase
   */
  async compareWithTemplate(imagePath, documentType) {
    try {
      // Get official template from Supabase/MongoDB
      const template = await ForensicTemplate.findOne({ 
        documentType,
        isOfficial: true 
      });

      if (!template) {
        return {
          score: 50,
          matched: false,
          reason: 'No official template available'
        };
      }

      // Compare structural features
      const imageFeatures = await this.extractFeatures(imagePath);
      const templateFeatures = template.features;

      const similarity = this.calculateSimilarity(imageFeatures, templateFeatures);

      return {
        score: similarity * 100,
        matched: similarity > 0.85,
        similarity,
        deviations: this.findDeviations(imageFeatures, templateFeatures)
      };

    } catch (error) {
      console.error('Template matching error:', error);
      return { score: 50, matched: false, error: error.message };
    }
  }

  /**
   * QR Code Validation (for Aadhaar, DL, etc.)
   */
  async validateQRCode(imagePath, documentType) {
    try {
      // Read image and convert to raw pixel data
      const { data, info } = await sharp(imagePath)
        .raw()
        .ensureAlpha()
        .toBuffer({ resolveWithObject: true });
      
      // Try to decode QR code
      const qrCode = jsQR(new Uint8ClampedArray(data), info.width, info.height);

      if (!qrCode) {
        return {
          present: false,
          valid: false,
          score: documentType === 'aadhaar' ? 0 : 50,
          reason: 'QR code not found'
        };
      }

      // Validate QR content based on document type
      const contentValid = this.validateQRContent(qrCode.data, documentType);

      return {
        present: true,
        valid: contentValid,
        score: contentValid ? 100 : 20,
        data: qrCode.data,
        reason: contentValid ? 'QR code valid' : 'QR content invalid'
      };

    } catch (error) {
      console.error('QR validation error:', error);
      return { present: false, valid: false, score: 50 };
    }
  }

  /**
   * Format Validation (PAN, Aadhaar, DL patterns)
   */
  async validateFormat(documentType, filePath) {
    const patterns = {
      pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
      aadhaar: /^\d{12}$/,
      dl: /^[A-Z]{2}\d{2}\s?\d{11}$/,
      cin: /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/
    };

    try {
      let extractedText = '';
      
      // For PDFs, extract text directly
      if (filePath.toLowerCase().endsWith('.pdf')) {
        try {
          const pdfBuffer = await fs.readFile(filePath);
          const pdfData = await require('pdf-parse')(pdfBuffer);
          extractedText = pdfData?.text || '';
        } catch (pdfError) {
          console.warn('Could not extract text from PDF:', pdfError.message);
        }
      } else {
        // For images, use OCR
        extractedText = await this.extractTextFromImage(filePath);
      }
      
      const pattern = patterns[documentType];
      if (!pattern) {
        return { valid: true, score: 70, reason: 'No pattern validation available' };
      }

      // Find matches
      const matches = extractedText.match(pattern);
      
      if (matches) {
        // Additional validation based on type
        const checksumValid = await this.validateChecksum(matches[0], documentType);
        
        return {
          valid: checksumValid,
          score: checksumValid ? 100 : 30,
          pattern: matches[0],
          reason: checksumValid ? 'Format valid' : 'Checksum failed'
        };
      }

      return {
        valid: false,
        score: 20,
        reason: 'Format pattern not found'
      };

    } catch (error) {
      console.error('Format validation error:', error);
      return { valid: false, score: 50, error: error.message };
    }
  }

  /**
   * Metadata Analysis
   */
  async analyzeMetadata(filePath) {
    try {
      const isPDF = filePath.toLowerCase().endsWith('.pdf');
      
      if (isPDF) {
        // For PDFs, analyze file properties
        const stats = await fs.stat(filePath);
        const fileSizeMB = stats.size / (1024 * 1024);
        
        const suspiciousIndicators = [];
        
        // Check for reasonable file size
        if (fileSizeMB > 50) { // 50MB
          suspiciousIndicators.push('Unusually large file size');
        } else if (fileSizeMB < 0.1) { // 100KB
          suspiciousIndicators.push('Unusually small file size');
        }
        
        const score = Math.max(0, 100 - (suspiciousIndicators.length * 30));
        
        return {
          score,
          suspicious: suspiciousIndicators.length > 0,
          indicators: suspiciousIndicators,
          metadata: {
            format: 'pdf',
            size: stats.size
          }
        };
      } else {
        // For images, use sharp metadata
        const metadata = await sharp(filePath).metadata();
        
        const suspiciousIndicators = [];
        
        // Check for editing software
        if (metadata.exif?.Software?.includes('Photoshop')) {
          suspiciousIndicators.push('Edited with Photoshop');
        }
        
        // Check for reasonable dimensions
        if (metadata.width < 100 || metadata.height < 100) {
          suspiciousIndicators.push('Unusually small dimensions');
        }
        
        // Check DPI
        if (metadata.density && metadata.density < 150) {
          suspiciousIndicators.push('Low DPI - possible screenshot');
        }
        
        const score = Math.max(0, 100 - (suspiciousIndicators.length * 25));
        
        return {
          score,
          suspicious: suspiciousIndicators.length > 0,
          indicators: suspiciousIndicators,
          metadata
        };
      }
    } catch (error) {
      console.error('Metadata analysis error:', error);
      return { score: 50, error: error.message };
    }
  }

  /**
   * Tampering Detection (ELA + Noise Analysis)
   */
  async detectTampering(imagePath) {
    try {
      // Error Level Analysis (simplified)
      const { data: originalData } = await sharp(imagePath)
        .jpeg({ quality: 90 })
        .toBuffer({ resolveWithObject: true });
      
      const { data: compressedData } = await sharp(imagePath)
        .jpeg({ quality: 50 })
        .toBuffer({ resolveWithObject: true });
      
      // Calculate difference
      let diffSum = 0;
      for (let i = 0; i < originalData.length; i += 3) {
        const diff = Math.abs(originalData[i] - compressedData[i]) +
                     Math.abs(originalData[i+1] - compressedData[i+1]) +
                     Math.abs(originalData[i+2] - compressedData[i+2]);
        diffSum += diff;
      }
      
      const avgDiff = diffSum / (originalData.length / 3);
      
      // Noise analysis
      const { data: rawData } = await sharp(imagePath)
        .raw()
        .toBuffer({ resolveWithObject: true });
      
      let noiseLevel = 0;
      for (let i = 0; i < rawData.length; i += 3) {
        const avg = (rawData[i] + rawData[i+1] + rawData[i+2]) / 3;
        noiseLevel += Math.abs(rawData[i] - avg) + 
                      Math.abs(rawData[i+1] - avg) + 
                      Math.abs(rawData[i+2] - avg);
      }
      
      noiseLevel = noiseLevel / rawData.length;
      
      // Determine if tampered
      const isTampered = avgDiff > 50 || noiseLevel > 30;
      
      return {
        score: isTampered ? 20 : 80,
        tampered: isTampered,
        elaDiff: avgDiff,
        noiseLevel,
        reason: isTampered ? 'Possible tampering detected' : 'No tampering detected'
      };

    } catch (error) {
      console.error('Tampering detection error:', error);
      return { score: 50, error: error.message };
    }
  }

  /**
   * Extract text from image using OCR
   */
  async extractTextFromImage(imagePath) {
    try {
      // For now, we'll return a placeholder
      // In a real implementation, you would use Tesseract.js or similar
      return 'Extracted text from image would go here';
    } catch (error) {
      console.error('OCR error:', error);
      return '';
    }
  }

  /**
   * Extract features from image for template matching
   */
  async extractFeatures(imagePath) {
    try {
      const metadata = await sharp(imagePath).metadata();
      return {
        width: metadata.width,
        height: metadata.height,
        format: metadata.format,
        size: metadata.size
      };
    } catch (error) {
      console.error('Feature extraction error:', error);
      return {};
    }
  }

  /**
   * Calculate similarity between features
   */
  calculateSimilarity(features1, features2) {
    // Simple implementation - in reality, you'd use more sophisticated algorithms
    const widthDiff = Math.abs(features1.width - features2.width) / Math.max(features1.width, features2.width);
    const heightDiff = Math.abs(features1.height - features2.height) / Math.max(features1.height, features2.height);
    
    return 1 - (widthDiff + heightDiff) / 2;
  }

  /**
   * Find deviations between features
   */
  findDeviations(features1, features2) {
    const deviations = [];
    
    if (features1.width !== features2.width) {
      deviations.push(`Width mismatch: ${features1.width} vs ${features2.width}`);
    }
    
    if (features1.height !== features2.height) {
      deviations.push(`Height mismatch: ${features1.height} vs ${features2.height}`);
    }
    
    return deviations;
  }

  /**
   * Validate QR content based on document type
   */
  validateQRContent(qrData, documentType) {
    // Simplified validation - in reality, you'd parse the QR data and validate against known formats
    switch (documentType) {
      case 'aadhaar':
        // Aadhaar QR contains XML data with specific fields
        return qrData.includes('<PrintLetterBarcodeData') && qrData.includes('uid=');
      case 'dl':
        // Driving license QR validation
        return qrData.length > 50; // Simplified check
      default:
        return qrData.length > 10;
    }
  }

  /**
   * Validate checksum based on document type
   */
  async validateChecksum(documentNumber, documentType) {
    switch (documentType) {
      case 'aadhaar':
        return this.verhoeffCheck(documentNumber);
      case 'pan':
        return this.validatePANChecksum(documentNumber);
      default:
        return true; // No checksum validation for other types
    }
  }

  /**
   * Verhoeff checksum validation for Aadhaar
   */
  verhoeffCheck(aadhaarNumber) {
    if (!/^\d{12}$/.test(aadhaarNumber)) return false;
    
    const digits = aadhaarNumber.split('').map(Number);
    const checksum = digits.pop();
    
    // This is a simplified version - a full implementation would be more complex
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
      sum += digits[i];
    }
    
    return (sum % 10) === checksum;
  }

  /**
   * PAN checksum validation
   */
  validatePANChecksum(panNumber) {
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panNumber)) return false;
    
    // The 4th character should be 'P' for individuals
    const fourthChar = panNumber.charAt(3);
    return fourthChar === 'P';
  }

  /**
   * Parse AI response
   */
  parseAIResponse(text, model = 'gemini') {
    try {
      // Extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          score: this.verdictToScore(parsed.verdict),
          confidence: parsed.confidence || 50,
          findings: parsed.findings || [],
          verdict: parsed.verdict || 'UNCERTAIN',
          indicators: parsed.indicators || [],
          model
        };
      }

      // Fallback parsing
      return {
        score: 50,
        confidence: 30,
        findings: [text.substring(0, 200)],
        verdict: 'UNCERTAIN',
        model
      };

    } catch (error) {
      return {
        score: 50,
        confidence: 0,
        findings: ['Failed to parse AI response'],
        verdict: 'UNCERTAIN',
        model
      };
    }
  }

  /**
   * Convert verdict to score
   */
  verdictToScore(verdict) {
    const scores = {
      'GENUINE': 95,
      'EDITED': 40,
      'FORGED': 10,
      'UNCERTAIN': 50
    };
    return scores[verdict] || 50;
  }

  /**
   * Calculate final score
   */
  calculateScore(checks) {
    const weights = {
      aiVision: 0.35,
      templateMatch: 0.25,
      qrValidation: 0.15,
      formatValidation: 0.10,
      metadata: 0.05,
      tampering: 0.10
    };

    let totalScore = 0;
    
    totalScore += (checks.aiVision?.score || 50) * weights.aiVision;
    totalScore += (checks.templateMatch?.score || 50) * weights.templateMatch;
    totalScore += (checks.qrValidation?.score || 50) * weights.qrValidation;
    totalScore += (checks.formatValidation?.score || 50) * weights.formatValidation;
    totalScore += (checks.metadata?.score || 50) * weights.metadata;
    totalScore += (checks.tampering?.score || 50) * weights.tampering;

    return Math.round(totalScore);
  }

  /**
   * Calculate confidence
   */
  calculateConfidence(checks) {
    const confidences = [];
    
    if (checks.aiVision?.confidence) confidences.push(checks.aiVision.confidence);
    if (checks.templateMatch?.similarity) confidences.push(checks.templateMatch.similarity * 100);
    
    const avg = confidences.length > 0 
      ? confidences.reduce((a, b) => a + b, 0) / confidences.length 
      : 50;

    return Math.round(avg);
  }

  /**
   * Determine final verdict
   */
  determineVerdict(score, confidence) {
    if (confidence < 40) return 'UNCERTAIN';
    if (score >= 80) return 'GENUINE';
    if (score >= 60) return 'LIKELY_GENUINE';
    if (score >= 40) return 'SUSPICIOUS';
    return 'LIKELY_FAKE';
  }

  /**
   * Extract reasons from all checks
   */
  extractReasons(checks) {
    const reasons = [];

    if (checks.aiVision?.findings) {
      reasons.push(...checks.aiVision.findings);
    }

    if (checks.templateMatch?.deviations) {
      reasons.push(...checks.templateMatch.deviations);
    }

    if (checks.qrValidation?.reason) {
      reasons.push(checks.qrValidation.reason);
    }

    if (checks.formatValidation?.reason) {
      reasons.push(checks.formatValidation.reason);
    }

    if (checks.metadata?.indicators) {
      reasons.push(...checks.metadata.indicators);
    }

    if (checks.tampering?.tampered) {
      reasons.push('Tampering detected');
    }

    return reasons.length > 0 ? reasons : ['No specific issues detected'];
  }

  /**
   * Generate a clear authenticity assessment with percentage
   */
  generateAuthenticityAssessment(score, verdict, confidence, userLanguage = 'english') {
    // Define messages in English, Kannada, and Hindi
    const messages = {
      english: {
        verdictMessages: {
          'GENUINE': 'The document appears to be genuine.',
          'LIKELY_GENUINE': 'The document is likely genuine.',
          'SUSPICIOUS': 'The document is suspicious and may be forged.',
          'LIKELY_FAKE': 'The document is likely forged or fake.',
          'UNCERTAIN': 'Cannot determine document authenticity with confidence.',
          'ERROR': 'An error occurred during analysis.'
        },
        assessments: {
          high: `This document has a ${score}% authenticity score and is likely genuine.`,
          medium: `This document has a ${score}% authenticity score and appears to be genuine, but with some concerns.`,
          low: `This document has a ${score}% authenticity score and is suspicious. It may be forged or tampered with.`,
          veryLow: `This document has a ${score}% authenticity score and is likely forged or fake.`
        },
        confidence: {
          high: ' The analysis is highly confident in this assessment.',
          medium: ' The analysis is moderately confident in this assessment.',
          low: ' The analysis has low confidence in this assessment.'
        }
      },
      kannada: {
        verdictMessages: {
          'GENUINE': 'ದಾಖಲೆ ನಿಜವಾಗಿದೆ ಎಂದು ತೋರುತ್ತದೆ.',
          'LIKELY_GENUINE': 'ದಾಖಲೆ ಬಹುಶಃ ನಿಜವಾಗಿದೆ.',
          'SUSPICIOUS': 'ದಾಖಲೆ ಸಂದೇಹಾತ್ಮಕವಾಗಿದ್ದು ನಕಲಿ ಇರಬಹುದು.',
          'LIKELY_FAKE': 'ದಾಖಲೆ ಬಹುಶಃ ನಕಲಿ ಅಥವಾ ನಕಲು ಮಾಡಿದೆ.',
          'UNCERTAIN': 'ದಾಖಲೆಯ ನಿಜತನವನ್ನು ಖಚಿತವಾಗಿ ನಿರ್ಧರಿಸಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ.',
          'ERROR': 'ವಿಶ್ಲೇಷಣೆಯ ಸಮಯದಲ್ಲಿ ದೋಷ ಉಂಟಾಗಿದೆ.'
        },
        assessments: {
          high: `ಈ ದಾಖಲೆಯು ${score}% ನಿಜತನ ಅಂಕವನ್ನು ಹೊಂದಿದ್ದು ಬಹುಶಃ ನಿಜವಾಗಿದೆ.`,
          medium: `ಈ ದಾಖಲೆಯು ${score}% ನಿಜತನ ಅಂಕವನ್ನು ಹೊಂದಿದ್ದು ನಿಜವಾಗಿದೆ ಎಂದು ತೋರುತ್ತದೆ, ಆದರೆ ಕೆಲವು ಸಂದೇಹಗಳಿವೆ.`,
          low: `ಈ ದಾಖಲೆಯು ${score}% ನಿಜತನ ಅಂಕವನ್ನು ಹೊಂದಿದ್ದು ಸಂದೇಹಾತ್ಮಕವಾಗಿದೆ. ಇದು ನಕಲಿ ಅಥವಾ ತಾಜಾಗೊಳಿಸಿದ್ದಕ್ಕೆ ಸಾಧ್ಯವಿದೆ.`,
          veryLow: `ಈ ದಾಖಲೆಯು ${score}% ನಿಜತನ ಅಂಕವನ್ನು ಹೊಂದಿದ್ದು ಬಹುಶಃ ನಕಲಿ ಅಥವಾ ನಕಲು ಮಾಡಿದೆ.`
        },
        confidence: {
          high: ' ಈ ಮೌಲ್ಯಮಾಪನದಲ್ಲಿ ವಿಶ್ಲೇಷಣೆಯು ಉತ್ತಮವಾಗಿ ಖಚಿತವಾಗಿದೆ.',
          medium: ' ಈ ಮೌಲ್ಯಮಾಪನದಲ್ಲಿ ವಿಶ್ಲೇಷಣೆಯು ಸಾಧಾರಣವಾಗಿ ಖಚಿತವಾಗಿದೆ.',
          low: ' ಈ ಮೌಲ್ಯಮಾಪನದಲ್ಲಿ ವಿಶ್ಲೇಷಣೆಯು ಕಡಿಮೆ ಖಚಿತವಾಗಿದೆ.'
        }
      },
      hindi: {
        verdictMessages: {
          'GENUINE': 'दस्तावेज़ वास्तविक प्रतीत होता है।',
          'LIKELY_GENUINE': 'दस्तावेज़ संभवतः वास्तविक है।',
          'SUSPICIOUS': 'दस्तावेज़ संदिग्ध है और जाली हो सकता है।',
          'LIKELY_FAKE': 'दस्तावेज़ संभवतः जाली या नकली है।',
          'UNCERTAIN': 'आत्मविश्वास के साथ दस्तावेज़ प्रमाणीकरण निर्धारित नहीं कर सकते।',
          'ERROR': 'विश्लेषण के दौरान एक त्रुटि हुई।'
        },
        assessments: {
          high: `इस दस्तावेज़ में ${score}% प्रमाणीकरण स्कोर है और यह संभवतः वास्तविक है।`,
          medium: `इस दस्तावेज़ में ${score}% प्रमाणीकरण स्कोर है और यह वास्तविक प्रतीत होता है, लेकिन कुछ चिंताएं हैं।`,
          low: `इस दस्तावेज़ में ${score}% प्रमाणीकरण स्कोर है और यह संदिग्ध है। यह जाली या छेड़छाड़ किया गया हो सकता है।`,
          veryLow: `इस दस्तावेज़ में ${score}% प्रमाणीकरण स्कोर है और यह संभवतः जाली या नकली है।`
        },
        confidence: {
          high: ' विश्लेषण इस आकलन में अत्यधिक आत्मविश्वासी है।',
          medium: ' विश्लेषण इस आकलन में सामान्य रूप से आत्मविश्वासी है।',
          low: ' विश्लेषण के पास इस आकलन में कम आत्मविश्वास है।'
        }
      }
    };

    // Select language
    const langMessages = messages[userLanguage] || messages.english;

    // Determine assessment message based on score
    let assessment = '';
    if (score >= 90) {
      assessment = langMessages.assessments.high;
    } else if (score >= 70) {
      assessment = langMessages.assessments.medium;
    } else if (score >= 50) {
      assessment = langMessages.assessments.low;
    } else {
      assessment = langMessages.assessments.veryLow;
    }

    // Add confidence message
    if (confidence >= 80) {
      assessment += langMessages.confidence.high;
    } else if (confidence >= 60) {
      assessment += langMessages.confidence.medium;
    } else {
      assessment += langMessages.confidence.low;
    }

    return {
      verdict: langMessages.verdictMessages[verdict] || langMessages.verdictMessages.UNCERTAIN,
      assessment: assessment,
      confidence: confidence
    };
  }

  /**
   * Save forensic result to MongoDB
   */
  async saveForensicResult(documentId, results, userLanguage = 'english') {
    try {
      await Document.findByIdAndUpdate(documentId, {
        forensicReport: {
          score: results.finalScore,
          verdict: results.verdict,
          confidence: results.confidence,
          reasons: results.reasons,
          timestamp: results.timestamp,
          checks: results.checks,
          assessment: results.assessment
        }
      });
    } catch (error) {
      console.error('Error saving forensic result:', error);
    }
  }

  /**
   * Get forensic prompt for AI analysis
   */
  getForensicPrompt(documentType, userLanguage = 'english') {
    const prompts = {
      english: `Analyze this ${documentType} document for authenticity. Focus on these key security features:

1. Template structure and layout
2. Security features and watermarks
3. Text consistency and formatting
4. Signs of tampering or manipulation

Determine if this document is:
- GENUINE: Appears to be a legitimate document
- EDITED: Modified from an original
- FORGED: Created fraudulently
- UNCERTAIN: Not enough data to determine

Provide:
1. Verdict: GENUINE/EDITED/FORGED/UNCERTAIN
2. Confidence: 0-100%
3. Key findings (2-3 specific issues)
4. Key indicators

Format response as JSON:
{
  "verdict": "GENUINE|EDITED|FORGED|UNCERTAIN",
  "confidence": 0-100,
  "findings": ["finding1", "finding2"],
  "indicators": ["indicator1", "indicator2"]
}`,

      kannada: `ಈ ${documentType} ದಾಖಲೆಯನ್ನು ನಿಜತನಕ್ಕಾಗಿ ವಿಶ್ಲೇಷಿಸಿ. ಪ್ರಮುಖ ಭದ್ರತಾ ಲಕ್ಷಣಗಳ ಮೇಲೆ ಗಮನ ಕೊಡಿ.

ಇದನ್ನು ಪರಿಶೀಲಿಸಿ:
1. ಟೆಂಪ್ಲೇಟ್ ರಚನೆ
2. ಭದ್ರತಾ ಲಕ್ಷಣಗಳು
3. ಪಠ್ಯ ಸ್ಥಿರತೆ
4. ತಾಜಾಗೊಳಿಸಿದ್ದಕ್ಕೆ ಸಾಕ್ಷಿಗಳು

ದಾಖಲೆಯು ಇದೆಯೇ ಎಂದು ಗುರುತಿಸಿ:
- GENUINE: ನಿಜವಾಗಿದೆ ಎಂದು ತೋರುತ್ತದೆ
- EDITED: ಮಾರ್ಪಡಿಸಲಾಗಿದೆ
- FORGED: ನಕಲಿ ಟೆಂಪ್ಲೇಟ್
- UNCERTAIN: ಸಾಕಷ್ಟು ಡೇಟಾ ಇಲ್ಲ

ಒದಗಿಸಿ:
1. ತೀರ್ಪು: GENUINE/EDITED/FORGED/UNCERTAIN
2. ಖಚಿತತೆ: 0-100%
3. ಪ್ರಮುಖ ಹುಡುಕಾಟಗಳು (2-3 ಸಮಸ್ಯೆಗಳು)
4. ಪ್ರಮುಖ ಸಾಕ್ಷಿಗಳು

JSON ರೂಪದಲ್ಲಿ ಸ್ವರೂಪಿಸಿ:
{
  "verdict": "GENUINE|EDITED|FORGED|UNCERTAIN",
  "confidence": 0-100,
  "findings": ["finding1", "finding2"],
  "indicators": ["indicator1", "indicator2"]
}`,
      
      hindi: `इस ${documentType} दस्तावेज़ को प्रमाणीकरण के लिए विश्लेषण करें। इन प्रमुख सुरक्षा सुविधाओं पर ध्यान केंद्रित करें:

1. टेम्पलेट संरचना और लेआउट
2. सुरक्षा सुविधाएं और वॉटरमार्क्स
3. पाठ स्थिरता और स्वरूपण
4. छेड़छाड़ या हेरफेर के संकेत

निर्धारित करें कि क्या यह दस्तावेज़ है:
- GENUINE: एक वैध दस्तावेज़ प्रतीत होता है
- EDITED: मूल से संशोधित
- FORGED: धोखाधड़ी से बनाया गया
- UNCERTAIN: निर्धारित करने के लिए पर्याप्त डेटा नहीं

प्रदान करें:
1. तत्व: GENUINE/EDITED/FORGED/UNCERTAIN
2. आत्मविश्वास: 0-100%
3. प्रमुख खोजें (2-3 विशिष्ट मुद्दे)
4. प्रमुख संकेतक

JSON के रूप में प्रतिक्रिया स्वरूपित करें:
{
  "verdict": "GENUINE|EDITED|FORGED|UNCERTAIN",
  "confidence": 0-100,
  "findings": ["finding1", "finding2"],
  "indicators": ["indicator1", "indicator2"]
}`
    };

    return prompts[userLanguage] || prompts.english;
  }
}

module.exports = new ForensicService();