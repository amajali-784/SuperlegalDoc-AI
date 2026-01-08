const { GoogleGenerativeAI } = require('@google/generative-ai');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const sharp = require('sharp');

// Initialize Google's Generative AI
let genAI = null;
if (process.env.GEMINI_API_KEY) {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    console.log('Gemini AI initialized for pictogram generation');
  } catch (error) {
    console.error('Failed to initialize Gemini AI:', error.message);
  }
}

// Directory to store generated pictograms
const PICTOGRAM_DIR = path.join(__dirname, '..', 'public', 'pictograms');

/**
 * Generate an image from document summary using Gemini AI
 * @param {string} summaryText - The summary text to generate an image for
 * @param {string} docType - Document type
 * @returns {Promise<Object>} - The generated image data
 */
const generatePictogram = async (summaryText, docType = 'other') => {
  try {
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🎨 GEMINI IMAGE GENERATION PROCESS');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📋 Document type:', docType);
    console.log('📝 Summary text length:', summaryText?.length || 0, 'characters');

    // Ensure the pictogram directory exists
    await fs.mkdir(PICTOGRAM_DIR, { recursive: true });
    console.log('✅ Pictogram directory ready:', PICTOGRAM_DIR);

    // Generate a unique filename for PNG image
    const filename = `pictogram-${uuidv4()}.png`;
    const filepath = path.join(PICTOGRAM_DIR, filename);
    console.log('📁 Generated filename:', filename);
    console.log('📂 Full filepath:', filepath);

    let description = `Visual representation of ${docType} document`;
    let svgContent;
    let imageBuffer;

    // Use ONLY Gemini to generate image description and create image
    if (!genAI || !summaryText) {
      console.error('❌ Gemini AI or summary text missing!');
      console.error('   Gemini AI available:', !!genAI);
      console.error('   Summary text available:', !!summaryText);
      throw new Error('Gemini AI is not available or summary text is missing');
    }
    console.log('✅ Gemini AI initialized and summary text available');

    try {
      // Use models that work for image generation
      const modelsToTry = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-pro'];
      let result;
      let lastError;

      const prompt = `You are creating a CLEAR, ANIMATED, and EASY-TO-UNDERSTAND visual IMAGE that EXPLAINS a document summary. Generate a complete ANIMATED SVG image that anyone, even illiterate people, can understand at a glance.

Document Type: ${docType}
Document Summary: ${summaryText.substring(0, 3000)}

CRITICAL REQUIREMENTS - The image MUST CLEARLY EXPLAIN THE SUMMARY:

1. ANIMATION IS REQUIRED:
   - Add smooth, simple animations to make the image come alive
   - Animate key elements: people talking (mouth movements, gestures), arrows moving, objects appearing/disappearing
   - Use SVG <animate> or <animateTransform> tags for smooth animations
   - Animate speech bubbles appearing if people are talking
   - Make animations loop smoothly to show continuous action
   - Keep animations simple and clear - not distracting

2. SHOW PEOPLE AND INTERACTIONS:
   - If the summary mentions people, SHOW them as simple, recognizable person figures
   - If people are talking or meeting, show speech bubbles or conversation indicators
   - Show people interacting: shaking hands, pointing, discussing, signing documents
   - Use simple stick figures or basic person shapes that are easy to recognize
   - Animate people: make them nod, gesture, or move slightly

3. CLEARLY EXPLAIN THE SUMMARY:
   - The image MUST visually tell the story of what the document is about
   - Show the main action or event from the summary
   - If it's a meeting, show people around a table talking
   - If it's a decision, show the decision being made (checkmark, approval, etc.)
   - If it's a transaction, show money or items being exchanged
   - If it's a date/event, show a calendar with the date highlighted
   - Make it OBVIOUS what the document is about just by looking at the image

4. USE SIMPLE, UNIVERSAL SYMBOLS:
   - Use common, recognizable symbols (arrows, checkmarks, X marks, circles, squares, triangles)
   - Use familiar icons (person icons, calendar icons, money icons, document icons, building icons)
   - Use basic shapes and colors that everyone recognizes
   - Add speech bubbles or thought bubbles if people are talking

5. CLEAR VISUAL HIERARCHY:
   - Put the MOST IMPORTANT information in the CENTER
   - Use LARGE, BOLD visual elements for key concepts
   - Use animated arrows or lines to show relationships and flow
   - Group related information together visually
   - Make the main subject of the summary the focal point

6. COLOR CODING:
   - Use GREEN for positive/approved/real things
   - Use RED for negative/rejected/fake things
   - Use BLUE for information/neutral things
   - Use YELLOW/ORANGE for warnings/important things
   - Keep colors bright and distinct

7. SIMPLE LAYOUT:
   - Divide the image into clear sections (top, middle, bottom OR left, center, right)
   - Use boxes or borders to separate different types of information
   - Leave enough white space so it's not cluttered
   - Make everything large enough to see clearly

8. VISUAL STORYTELLING WITH ANIMATION:
   - Show a sequence or timeline with animated progression
   - Use before/after comparisons with smooth transitions
   - Show relationships with animated connecting lines or arrows
   - Use size differences to show importance (bigger = more important)
   - Animate elements appearing in sequence to tell the story

9. KEY ELEMENTS TO INCLUDE (ANIMATED):
   - What type of document it is (animated document icon)
   - Main people involved (animated person figures, talking/interacting)
   - Important dates (animated calendar icons or timeline)
   - Key amounts or numbers (large, bold numbers with animated money icons)
   - Main action or outcome (animated action symbols like arrows, checkmarks, or X marks)
   - Speech bubbles or conversation indicators if people are talking

10. ANIMATION EXAMPLES TO INCLUDE:
    - People talking: animate mouth opening/closing, speech bubbles appearing
    - Meetings: animate people nodding, hands raising, documents being passed
    - Decisions: animate checkmarks appearing, arrows pointing, approvals happening
    - Transactions: animate money or items moving, hands exchanging
    - Timelines: animate dates appearing in sequence, progress bars filling
    - Processes: animate steps happening one after another

Think of this as creating an ANIMATED INFOGRAPHIC or CARTOON that clearly explains the document summary. Like an animated storyboard or simple animated diagram - instantly recognizable, clear, and engaging.

CRITICAL SVG REQUIREMENTS:
- The SVG tag MUST include: xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
- ALL animations MUST use proper namespace declarations
- The SVG must be valid XML and properly formatted
- Dimensions must be exactly 800x600 pixels
- Use bright, contrasting colors
- Make all elements large and clear
- Include multiple smooth, looping animations
- Animations should help explain the summary, not just be decorative

Output ONLY the complete, valid SVG code (starting with <?xml version="1.0" encoding="UTF-8"?> and ending with </svg>).
Do NOT include any explanation, description, markdown formatting, or text outside the SVG tags - ONLY the raw SVG code.

The SVG must be 800x600 pixels and should be a complete, standalone ANIMATED visual IMAGE that CLEARLY EXPLAINS the document summary in the SIMPLEST, MOST UNDERSTANDABLE way possible.`;

      console.log('🚀 Calling Gemini API to generate SVG image...');
      console.log('📤 Sending prompt to Gemini (length:', prompt.length, 'chars)');

      // Try each model until one works
      for (const modelName of modelsToTry) {
        try {
          console.log(`   Trying model: ${modelName}...`);
          const model = genAI.getGenerativeModel({ model: modelName });
          result = await model.generateContent(prompt);
          console.log(`✅ Successfully used ${modelName} for image generation!`);
          break; // Success, exit loop
        } catch (modelError) {
          lastError = modelError;
          console.warn(`   ${modelName} failed:`, modelError.message);
          continue; // Try next model
        }
      }

      // If all models failed, throw error
      if (!result) {
        throw new Error(`All models failed. Last error: ${lastError?.message || 'Unknown error'}`);
      }

      const response = await result.response;
      let responseText = response.text();
      console.log('✅ Gemini response received!');
      console.log('   Response length:', responseText.length, 'characters');
      console.log('   First 300 chars:', responseText.substring(0, 300));

      // Extract SVG code from response
      console.log('🔍 Extracting SVG code from Gemini response...');

      // First, try to extract from code blocks (most common)
      if (responseText.includes('```xml')) {
        console.log('   Found ```xml code block, extracting...');
        const parts = responseText.split('```xml');
        if (parts.length > 1) {
          svgContent = parts[1].split('```')[0].trim();
          console.log('   Extracted from ```xml block');
        }
      } else if (responseText.includes('```svg')) {
        console.log('   Found ```svg code block, extracting...');
        const parts = responseText.split('```svg');
        if (parts.length > 1) {
          svgContent = parts[1].split('```')[0].trim();
          console.log('   Extracted from ```svg block');
        }
      } else if (responseText.includes('```')) {
        console.log('   Found generic ``` code block, extracting...');
        const parts = responseText.split('```');
        if (parts.length > 1) {
          // Get the content between first and second ```
          svgContent = parts[1].split('```')[0].trim();
          // Remove language identifier if present (e.g., "xml", "svg")
          if (svgContent.startsWith('xml') || svgContent.startsWith('svg')) {
            svgContent = svgContent.substring(3).trim();
          }
          console.log('   Extracted from generic code block');
        }
      }

      // If not found in code blocks, try to find SVG tags directly
      if (!svgContent || !svgContent.includes('<svg')) {
        console.log('   Searching for <svg> tag directly...');
        if (responseText.includes('<svg')) {
          const svgStart = responseText.indexOf('<svg');
          const svgEnd = responseText.lastIndexOf('</svg>') + 6;
          if (svgStart !== -1 && svgEnd > svgStart) {
            svgContent = responseText.substring(svgStart, svgEnd);
            console.log('   Extracted SVG from direct tag search');
          }
        }
      }

      // Final fallback - use the whole response if it looks like SVG
      if (!svgContent || !svgContent.includes('<svg')) {
        console.log('   Using entire response as fallback...');
        svgContent = responseText.trim();
      }

      // Clean up: Remove any remaining markdown or extra whitespace
      svgContent = svgContent.trim();

      // Remove leading/trailing markdown code block markers if still present
      if (svgContent.startsWith('```')) {
        console.log('   Removing leading markdown markers...');
        svgContent = svgContent.replace(/^```[a-z]*\n?/i, '').trim();
      }
      if (svgContent.endsWith('```')) {
        console.log('   Removing trailing markdown markers...');
        svgContent = svgContent.replace(/\n?```$/i, '').trim();
      }

      // Ensure it starts with <?xml or <svg
      if (!svgContent.startsWith('<?xml') && !svgContent.startsWith('<svg')) {
        // Try to find the actual start
        const xmlStart = svgContent.indexOf('<?xml');
        const svgStart = svgContent.indexOf('<svg');
        const actualStart = xmlStart !== -1 ? xmlStart : (svgStart !== -1 ? svgStart : 0);
        if (actualStart > 0) {
          console.log(`   Removing ${actualStart} leading characters before SVG start...`);
          svgContent = svgContent.substring(actualStart).trim();
        }
      }

      // Log the first few characters to verify
      console.log('   First 100 chars of extracted SVG:', svgContent.substring(0, 100));

      // Validate that we have SVG content
      if (!svgContent || !svgContent.includes('<svg')) {
        console.error('❌ Invalid SVG content after extraction!');
        console.error('   SVG content length:', svgContent?.length || 0);
        console.error('   First 500 chars:', svgContent?.substring(0, 500) || 'No content');
        throw new Error('Gemini did not generate valid SVG code');
      }

      console.log('✅ Valid SVG content extracted!');
      console.log('   SVG length:', svgContent.length, 'characters');
      console.log('   Starts with:', svgContent.substring(0, 50));

      // Fix SVG: Ensure required namespaces are present
      console.log('🔧 Sanitizing and fixing SVG...');

      // Comprehensive fix for duplicate attributes that might cause parsing errors
      // Process each SVG tag individually to remove duplicate attributes
      // First, handle all tags (both self-closing and regular) with a more robust approach
      svgContent = svgContent.replace(/<([a-zA-Z][a-zA-Z0-9]*)\b([^>]*?)>/g, (fullTag, tagName, attrs) => {
        // Parse attributes and keep only the first occurrence of each
        // Special handling for xmlns attributes which have colons in their names
        const attrRegex = /([a-zA-Z][a-zA-Z0-9-:]*)="([^"]*)"/g;
        const foundAttrs = new Map();
        let match;

        // Extract all attributes
        let matchCopy;
        while ((match = attrRegex.exec(attrs)) !== null) {
          // Create a copy to avoid issues with regex state
          matchCopy = [...match];
          const [, attrName, attrValue] = matchCopy;
          // Only store the first occurrence of each attribute
          if (!foundAttrs.has(attrName)) {
            foundAttrs.set(attrName, attrValue);
          }
        }

        // Rebuild attributes string with unique attributes only
        let uniqueAttrs = '';
        if (foundAttrs.size > 0) {
          uniqueAttrs = ' ' + Array.from(foundAttrs.entries())
            .map(([name, value]) => `${name}="${value}"`)
            .join(' ');
        }

        // Preserve self-closing tag format if original was self-closing
        const isSelfClosing = fullTag.endsWith('/>');
        return `<${tagName}${uniqueAttrs}${isSelfClosing ? ' />' : '>'}`;
      });

      if (svgContent.includes('xlink:href') || svgContent.includes('xlink=')) {
        // Check if xlink namespace is declared
        if (!svgContent.includes('xmlns:xlink=')) {
          console.log('   Adding missing xlink namespace declaration...');
          // Add xlink namespace to the svg tag
          svgContent = svgContent.replace(
            /<svg([^>]*)>/,
            (match, attrs) => {
              if (!attrs.includes('xmlns:xlink=')) {
                return `<svg${attrs} xmlns:xlink="http://www.w3.org/1999/xlink">`;
              }
              return match;
            }
          );
        }
      }

      // Ensure base SVG namespace is present
      if (!svgContent.includes('xmlns="http://www.w3.org/2000/svg"')) {
        console.log('   Adding missing SVG namespace declaration...');
        svgContent = svgContent.replace(
          /<svg([^>]*)>/,
          (match, attrs) => {
            if (!attrs.includes('xmlns=')) {
              return `<svg${attrs} xmlns="http://www.w3.org/2000/svg">`;
            }
            return match;
          }
        );
      }

      console.log('✅ SVG sanitized and fixed!');

      // Extract description from SVG or use default
      description = `Visual image explaining ${docType} document summary generated by Gemini AI`;

      // Convert SVG to PNG image using sharp
      try {
        console.log('🔄 Converting SVG to PNG using sharp...');
        imageBuffer = await sharp(Buffer.from(svgContent))
          .resize(800, 600, {
            fit: 'contain',
            background: { r: 255, g: 255, b: 255, alpha: 1 }
          })
          .png()
          .toBuffer();
        console.log('✅ PNG conversion successful!');
        console.log('   PNG buffer size:', imageBuffer.length, 'bytes');
        console.log('   Image dimensions: 800x600 pixels');
      } catch (convertError) {
        console.error('❌ SVG to PNG conversion failed!');
        console.error('   Error:', convertError.message);
        console.error('   Stack:', convertError.stack);

        // Try a fallback approach - create a simple placeholder image
        console.log('🔄 Trying fallback approach with simplified SVG...');
        const simpleSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
  <rect width="800" height="600" fill="#f0f0f0"/>
  <text x="400" y="300" text-anchor="middle" font-family="Arial" font-size="24" fill="#333">
    Document Visualization
  </text>
  <text x="400" y="340" text-anchor="middle" font-family="Arial" font-size="16" fill="#666">
    ${docType} document summary
  </text>
</svg>`;

        try {
          imageBuffer = await sharp(Buffer.from(simpleSvg))
            .resize(800, 600, {
              fit: 'contain',
              background: { r: 255, g: 255, b: 255, alpha: 1 }
            })
            .png()
            .toBuffer();
          console.log('✅ Fallback PNG conversion successful!');
        } catch (fallbackError) {
          console.error('❌ Fallback SVG to PNG conversion also failed!');
          throw new Error(`Failed to convert SVG to PNG: ${convertError.message}`);
        }
      }
    } catch (error) {
      console.error('Gemini image generation failed:', error);
      throw new Error(`Failed to generate image using Gemini: ${error.message}`);
    }

    // Save the PNG image file locally first
    console.log('💾 Saving PNG image to local storage...');
    console.log('   File path:', filepath);
    await fs.writeFile(filepath, imageBuffer);
    console.log('✅ PNG image saved to local storage!');

    // Verify file was saved locally
    try {
      const stats = await fs.stat(filepath);
      console.log('✅ File verified in local storage!');
      console.log('   File size:', stats.size, 'bytes');
      console.log('   File exists:', true);

      if (stats.size === 0) {
        throw new Error('Saved file is empty');
      }
    } catch (statError) {
      console.error('❌ Error verifying saved file!');
      console.error('   Error:', statError.message);
      throw new Error(`Failed to verify saved image file: ${statError.message}`);
    }

    // Return the URL path (file is now stored locally and will be served by Express static middleware)
    const imageUrl = `/pictograms/${filename}`;
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ IMAGE GENERATION COMPLETE!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🖼️  Image URL:', imageUrl);
    console.log('📂 Full file path:', filepath);
    console.log('📝 Description:', description);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    return {
      imageUrl: imageUrl,
      description: description,
      model: 'gemini-ai-image-generator'
    };
  } catch (error) {
    console.error('Error generating image:', error);
    console.error('Error stack:', error.stack);
    throw new Error(`Failed to generate image: ${error.message}`);
  }
};


module.exports = {
  generatePictogram
};
