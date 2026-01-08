// Google Translate utility for dynamic content translation

const LANGUAGE_CODES = {
  english: 'en',
  kannada: 'kn',
  hindi: 'hi'
};

// Simple fallback translations for common terms
const FALLBACK_TRANSLATIONS = {
  english: {
    'Summary not available': 'Summary not available',
    'Unknown': 'Unknown',
    'Untitled Document': 'Untitled Document',
    'Document Summary': 'Document Summary',
    'Key Points': 'Key Points',
    'Risk Factors': 'Risk Factors',
    'Confidence Score': 'Confidence Score',
    'Authenticity Score': 'Authenticity Score',
    'Document Type': 'Document Type',
    'Upload Date': 'Upload Date',
    'File Size': 'File Size',
    'Status': 'Status',
    'Processed': 'Processed',
    'Processing': 'Processing',
    'Uploaded': 'Uploaded',
    'Error': 'Error',
    'High': 'High',
    'Medium': 'Medium',
    'Low': 'Low',
    'GENUINE': 'Genuine',
    'SUSPICIOUS': 'Suspicious',
    'FORGED': 'Forged'
  },
  kannada: {
    'Summary not available': 'ಸಾರಾಂಶ ಲಭ್ಯವಿಲ್ಲ',
    'Unknown': 'ಅಜ್ಞಾತ',
    'Untitled Document': 'ಶೀರ್ಷಿಕೆಯಿಲ್ಲದ ದಾಖಲೆ',
    'Document Summary': 'ದಾಖಲೆ ಸಾರಾಂಶ',
    'Key Points': 'ಮುಖ್ಯ ಅಂಶಗಳು',
    'Risk Factors': 'ಅಪಾಯ ಅಂಶಗಳು',
    'Confidence Score': 'ವಿಶ್ವಾಸದ ಸ್ಕೋರ್',
    'Authenticity Score': 'ನಿಜತನ ಸ್ಕೋರ್',
    'Document Type': 'ದಾಖಲೆ ಪ್ರಕಾರ',
    'Upload Date': 'ಅಪ್‌ಲೋಡ್ ದಿನಾಂಕ',
    'File Size': 'ಫೈಲ್ ಗಾತ್ರ',
    'Status': 'ಸ್ಥಿತಿ',
    'Processed': 'ಸಂಸ್ಕರಿಸಲಾಗಿದೆ',
    'Processing': 'ಸಂಸ್ಕರಣೆ',
    'Uploaded': 'ಅಪ್‌ಲೋಡ್ ಮಾಡಲಾಗಿದೆ',
    'Error': 'ದೋಷ',
    'High': 'ಎತ್ತರ',
    'Medium': 'ಮಧ್ಯಮ',
    'Low': 'ಕೆಳ',
    'GENUINE': 'ನಿಜ',
    'SUSPICIOUS': 'ಸಂಶಯಾಸ್ಪದ',
    'FORGED': 'ನಕಲಿ'
  },
  hindi: {
    'Summary not available': 'सारांश उपलब्ध नहीं',
    'Unknown': 'अज्ञात',
    'Untitled Document': 'शीर्षकहीन दस्तावेज़',
    'Document Summary': 'दस्तावेज़ सारांश',
    'Key Points': 'मुख्य बिंदु',
    'Risk Factors': 'जोखिम कारक',
    'Confidence Score': 'आत्मविश्वास स्कोर',
    'Authenticity Score': 'प्रमाणिकता स्कोर',
    'Document Type': 'दस्तावेज़ प्रकार',
    'Upload Date': 'अपलोड तिथि',
    'File Size': 'फ़ाइल आकार',
    'Status': 'स्थिति',
    'Processed': 'संसाधित',
    'Processing': 'प्रसंस्करण',
    'Uploaded': 'अपलोड किया गया',
    'Error': 'त्रुटि',
    'High': 'उच्च',
    'Medium': 'मध्यम',
    'Low': 'कम',
    'GENUINE': 'वास्तविक',
    'SUSPICIOUS': 'संदिग्ध',
    'FORGED': 'जाली'
  }
};

/**
 * Simple fallback translation for common terms
 * @param {string} text - Text to translate
 * @param {string} targetLang - Target language
 * @returns {string} - Translated text or original text
 */
const fallbackTranslate = (text, targetLang) => {
  if (targetLang === 'english') {
    return text;
  }

  return FALLBACK_TRANSLATIONS[targetLang]?.[text] || text;
};

/**
 * Translate text using Google Translate API (or fallback method)
 * @param {string} text - Text to translate
 * @param {string} targetLang - Target language (english, kannada, hindi)
 * @returns {Promise<string>} - Translated text
 */
export const translateText = async (text, targetLang) => {
  // If already in English or no text, return as is
  if (!text || targetLang === 'english') {
    return text;
  }

  // Try fallback translation first for common terms
  const fallbackResult = fallbackTranslate(text, targetLang);
  if (fallbackResult !== text) {
    return fallbackResult;
  }

  const targetCode = LANGUAGE_CODES[targetLang] || 'en';

  try {
    // Using Google Translate's free API endpoint
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetCode}&dt=t&q=${encodeURIComponent(text)}`;

    // Add a timeout to prevent hanging
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

    const response = await fetch(url, {
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Translation API error: ${response.status}`);
    }

    const data = await response.json();

    // Extract translated text from response
    if (data && data[0] && data[0][0] && data[0][0][0]) {
      return data[0].map(item => item[0]).join('');
    }

    return text; // Fallback to original text
  } catch (error) {
    console.warn('Translation failed, using original text:', error.message);
    // Try to use browser's built-in translation API as a last resort
    if (typeof window !== 'undefined' && window.google && window.google.translate) {
      try {
        // This would require the Google Translate API to be loaded
        // This is just a placeholder for future implementation
        console.log('Browser translation API could be used here');
      } catch (browserError) {
        console.warn('Browser translation also failed:', browserError.message);
      }
    }
    return text; // Return original text on error
  }
};

/**
 * Translate multiple texts in batch
 * @param {Array<string>} texts - Array of texts to translate
 * @param {string} targetLang - Target language
 * @returns {Promise<Array<string>>} - Array of translated texts
 */
export const translateBatch = async (texts, targetLang) => {
  if (targetLang === 'english' || !texts || texts.length === 0) {
    return texts || [];
  }

  try {
    const promises = texts.map(text => translateText(text, targetLang));
    return await Promise.all(promises);
  } catch (error) {
    console.error('Batch translation error:', error);
    return texts || [];
  }
};

/**
 * Translate object values recursively
 * @param {Object} obj - Object with text values
 * @param {string} targetLang - Target language
 * @returns {Promise<Object>} - Object with translated values
 */
export const translateObject = async (obj, targetLang) => {
  if (targetLang === 'english' || !obj) {
    return obj;
  }

  const translated = {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      translated[key] = await translateText(value, targetLang);
    } else if (typeof value === 'object' && value !== null) {
      translated[key] = await translateObject(value, targetLang);
    } else {
      translated[key] = value;
    }
  }

  return translated;
};

/**
 * Custom hook for using translation in components
 * @param {string} language - Current language
 * @returns {Function} - Translation function
 */
export const useAutoTranslate = (language) => {
  return async (text) => {
    return await translateText(text, language);
  };
};