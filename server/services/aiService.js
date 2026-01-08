const { GoogleGenerativeAI } = require('@google/generative-ai');

const fs = require('fs').promises;
const path = require('path');

// Initialize Google's Generative AI
let genAI = null;
if (process.env.GEMINI_API_KEY) {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log('Gemini AI initialized for document summarization');
  } catch (error) {
    console.error('Failed to initialize Gemini AI:', error.message);
  }
}

/**
 * Process document with AI using file upload (supports images and PDFs)
 * @param {Object} params - Document processing parameters
 * @param {string} params.filePath - Path to the document file
 * @param {string} params.text - Optional extracted text (fallback)
 * @param {string} params.language - Language for summary
 * @param {string} params.docType - Document type
 * @returns {Promise<Object>} - AI processing results
 */
const processDocumentWithAI = async ({ documentId, filePath, text, language = 'english', docType = 'other' }) => {
  try {
    if (!genAI) {
      throw new Error('Gemini AI not initialized - check API key configuration');
    }

    // Try models in order of preference
    const modelsToTry = ['gemini-2.0-flash', 'gemini-pro'];
    let result;
    let lastError;

    // Prepare the prompt to generate summaries in all three languages
    const prompt = `Analyze this ${docType} document and provide a comprehensive summary in English, Kannada (ಕನ್ನಡ), and Hindi (हिंदी).
    Include:
    1. A detailed summary of the document content
    2. Key points and important clauses
    3. Legal implications if any
    4. Parties involved
    5. Important dates
    
    Format the response as a JSON object with the following structure:
    {
      "summary": "A comprehensive summary of the document in English",
      "keyPoints": ["Point 1", "Point 2", ...],
      "documentType": "Type of document",
      "partiesInvolved": ["Party 1", "Party 2", ...],
      "keyDates": {"event": "date", ...},
      "translatedText": {
        "english": "The summary in English",
        "kannada": "ದಾಖಲೆಯ ಸಾರಾಂಶ ಕನ್ನಡದಲ್ಲಿ",
        "hindi": "दस्तावेज़ का सारांश हिंदी में"
      }
    }`;

    const textPrompt = `Analyze the following ${docType} document text and provide a detailed summary in English, Kannada (ಕನ್ನಡ), and Hindi (हिंदी).
    Include key points, important clauses, and any legal implications. Format the response as a JSON object with the following structure:
    {
      "summary": "A comprehensive summary of the document in English",
      "keyPoints": ["Point 1", "Point 2", ...],
      "documentType": "Type of document",
      "partiesInvolved": ["Party 1", "Party 2", ...],
      "keyDates": {"event": "date", ...},
      "translatedText": {
        "english": "The summary in English",
        "kannada": "ದಾಖಲೆಯ ಸಾರಾಂಶ ಕನ್ನಡದಲ್ಲಿ",
        "hindi": "दस्तावेज़ का सारांश हिंदी में"
      }
    }
    
    Document text: ${text ? text.substring(0, 30000) : 'No text provided'}`;

    // Try each model until one works
    for (const modelName of modelsToTry) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        
        // If file path is provided, use file upload (preferred method)
        if (filePath) {
          try {
            // Read file as base64
            const fileBuffer = await fs.readFile(filePath);
            const base64File = fileBuffer.toString('base64');
            
            // Determine MIME type
            const isPDF = filePath.toLowerCase().endsWith('.pdf');
            const mimeType = isPDF ? 'application/pdf' : 
                            filePath.toLowerCase().endsWith('.png') ? 'image/png' :
                            filePath.toLowerCase().endsWith('.jpg') || filePath.toLowerCase().endsWith('.jpeg') ? 'image/jpeg' :
                            'image/jpeg';

            result = await model.generateContent([
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64File
                }
              },
              prompt
            ]);
            
            console.log(`Successfully used ${modelName} for file upload`);
            break; // Success, exit loop
          } catch (fileError) {
            // Check if this is a quota/rate limit error
            if (fileError.message.includes('429') || fileError.message.includes('quota') || fileError.message.includes('billing')) {
              console.warn(`${modelName} quota exceeded, trying next model:`, fileError.message);
              lastError = fileError;
              continue; // Try next model
            }
            
            // If file upload fails with this model, try text-based with same model
            if (text) {
              try {
                result = await model.generateContent(textPrompt);
                console.log(`Successfully used ${modelName} for text analysis (file upload failed)`);
                break; // Success, exit loop
              } catch (textError) {
                // Check if this is a quota/rate limit error
                if (textError.message.includes('429') || textError.message.includes('quota') || textError.message.includes('billing')) {
                  console.warn(`${modelName} quota exceeded for text analysis:`, textError.message);
                  lastError = textError;
                  continue; // Try next model
                }
                
                lastError = textError;
                console.warn(`${modelName} failed for both file and text:`, textError.message);
                continue; // Try next model
              }
            } else {
              lastError = fileError;
              console.warn(`${modelName} file upload failed:`, fileError.message);
              continue; // Try next model
            }
          }
        } else if (text) {
          // Text-based analysis
          try {
            result = await model.generateContent(textPrompt);
            console.log(`Successfully used ${modelName} for text analysis`);
            break; // Success, exit loop
          } catch (textError) {
            // Check if this is a quota/rate limit error
            if (textError.message.includes('429') || textError.message.includes('quota') || textError.message.includes('billing')) {
              console.warn(`${modelName} quota exceeded for text analysis:`, textError.message);
              lastError = textError;
              continue; // Try next model
            }
            
            lastError = textError;
            console.warn(`${modelName} text analysis failed:`, textError.message);
            continue; // Try next model
          }
        } else {
          throw new Error('Either filePath or text must be provided');
        }
      } catch (modelError) {
        // Check if this is a quota/rate limit error
        if (modelError.message.includes('429') || modelError.message.includes('quota') || modelError.message.includes('billing')) {
          console.warn(`${modelName} quota exceeded:`, modelError.message);
          lastError = modelError;
          continue; // Try next model
        }
        
        lastError = modelError;
        console.warn(`${modelName} failed:`, modelError.message);
        continue; // Try next model
      }
    }

    // If all models failed, try to use a simple text extraction fallback
    if (!result) {
      console.warn('All AI models failed, attempting fallback processing...');
      
      // Try to extract text from the file if possible
      if (filePath) {
        try {
          if (filePath.toLowerCase().endsWith('.pdf')) {
            const pdfBuffer = await fs.readFile(filePath);
            const pdfParse = require('pdf-parse');
            const pdfData = await pdfParse(pdfBuffer);
            const extractedText = pdfData?.text || 'Unable to extract text from PDF';
            
            return {
              success: true,
              summary: `Document Summary (Text Extraction Fallback):\n\n${extractedText.substring(0, 1000)}${extractedText.length > 1000 ? '...' : ''}`,
              keyPoints: ['Text extracted from document using fallback method'],
              documentType: docType,
              partiesInvolved: [],
              keyDates: {},
              translatedText: {
                english: `Document Summary (Text Extraction Fallback):\n\n${extractedText.substring(0, 1000)}${extractedText.length > 1000 ? '...' : ''}`,
                kannada: '',
                hindi: ''
              }
            };
          } else {
            // For images, we can't do much without OCR, but we can return a basic response
            return {
              success: true,
              summary: 'Document uploaded successfully, but AI analysis failed. Please try again later when AI services are available.',
              keyPoints: ['AI analysis temporarily unavailable'],
              documentType: docType,
              partiesInvolved: [],
              keyDates: {},
              translatedText: {
                english: 'Document uploaded successfully, but AI analysis failed. Please try again later when AI services are available.',
                kannada: '',
                hindi: ''
              }
            };
          }
        } catch (fallbackError) {
          console.error('Fallback processing also failed:', fallbackError);
        }
      }
      
      throw new Error(`All AI models failed. Last error: ${lastError?.message || 'Unknown error'}`);
    }
    
    const response = await result.response;
    const responseText = response.text();
    
    try {
      // Try to parse the response as JSON
      // Sometimes Gemini wraps JSON in markdown code blocks
      let jsonText = responseText;
      if (jsonText.includes('```json')) {
        jsonText = jsonText.split('```json')[1].split('```')[0].trim();
      } else if (jsonText.includes('```')) {
        jsonText = jsonText.split('```')[1].split('```')[0].trim();
      }
      
      const parsedResponse = JSON.parse(jsonText);
      
      // Ensure translatedText is properly formatted as an object with all three languages
      let translatedText = {};
      if (parsedResponse.translatedText) {
        if (typeof parsedResponse.translatedText === 'object' && !Array.isArray(parsedResponse.translatedText)) {
          // Already an object, use it
          translatedText = {
            english: parsedResponse.translatedText.english || parsedResponse.summary || '',
            kannada: parsedResponse.translatedText.kannada || '',
            hindi: parsedResponse.translatedText.hindi || ''
          };
        } else {
          // If it's a string, assume it's in the requested language
          translatedText = {
            english: parsedResponse.translatedText,
            kannada: '',
            hindi: ''
          };
        }
      } else {
        // No translatedText, use summary for English
        translatedText = {
          english: parsedResponse.summary || '',
          kannada: '',
          hindi: ''
        };
      }
      
      return {
        success: true,
        summary: parsedResponse.summary || '',
        keyPoints: parsedResponse.keyPoints || [],
        documentType: parsedResponse.documentType || docType,
        partiesInvolved: parsedResponse.partiesInvolved || [],
        keyDates: parsedResponse.keyDates || {},
        translatedText: translatedText
      };
    } catch (parseError) {
      // If parsing fails, return the raw text in English only
      console.warn('Failed to parse AI response as JSON, returning raw text');
      return {
        success: true,
        summary: responseText,
        keyPoints: [],
        translatedText: {
          english: responseText,
          kannada: '',
          hindi: ''
        }
      };
    }
  } catch (error) {
    console.error('AI processing error:', error);
    throw new Error(`AI processing failed: ${error.message}`);
  }
};

/**
 * Generate a forensic analysis report for a document
 * @param {Object} params - Document parameters
 * @returns {Promise<Object>} - Forensic analysis results
 */
const generateForensicAnalysis = async ({ documentId, text, language = 'english' }) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    
    const prompt = `Analyze the following document for authenticity and potential forgeries. 
    Check for inconsistencies, anomalies, and signs of tampering. Respond in ${language} with a JSON object containing:
    {
      "isAuthentic": boolean,
      "confidence": number (0-100),
      "anomalies": [{"type": string, "description": string, "severity": "LOW|MEDIUM|HIGH"}],
      "verdict": "GENUINE|LIKELY_GENUINE|SUSPICIOUS|LIKELY_FAKE|INCONCLUSIVE",
      "reasons": [string],
      "recommendations": [string]
    }
    
    Document text: ${text.substring(0, 30000)}`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const responseText = response.text();
    
    try {
      return JSON.parse(responseText);
    } catch (e) {
      console.warn('Failed to parse forensic analysis as JSON');
      return {
        isAuthentic: false,
        confidence: 0,
        anomalies: [],
        verdict: 'INCONCLUSIVE',
        reasons: ['Failed to analyze document'],
        recommendations: ['Manual review recommended']
      };
    }
  } catch (error) {
    console.error('Forensic analysis error:', error);
    throw new Error(`Forensic analysis failed: ${error.message}`);
  }
};

module.exports = {
  processDocumentWithAI,
  generateForensicAnalysis
};
