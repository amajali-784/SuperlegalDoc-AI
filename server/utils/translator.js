// Translation utility for multilingual support

// Mock translation function for development
const translateText = async (text, targetLanguage) => {
    console.log(`Translating text to ${targetLanguage}`);

    // Simulate translation delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Language mapping
    const languageMap = {
        'kannada': 'kn',
        'kn': 'kn',
        'hindi': 'hi',
        'hi': 'hi',
        'english': 'en',
        'en': 'en'
    };

    const langCode = languageMap[targetLanguage.toLowerCase()] || 'en';

    // Mock translations for common phrases
    const mockTranslations = {
        'en': {
            'This is a mock summary as the AI service is currently unavailable.': 'This is a mock summary as the AI service is currently unavailable.',
            'Document summary not available': 'Document summary not available',
            'This document has been processed and summarized.': 'This document has been processed and summarized.',
            'Key elements include': 'Key elements include',
            'Please review the full document for complete details.': 'Please review the full document for complete details.'
        },
        'kn': {
            'This is a mock summary as the AI service is currently unavailable.': 'AI ಸೇವೆಯು ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲದಿರುವುದರಿಂದ ಇದು ಒಂದು ಮಾಕ್ ಸಾರಾಂಶವಾಗಿದೆ.',
            'Document summary not available': 'ದಾಖಲೆ ಸಾರಾಂಶ ಲಭ್ಯವಿಲ್ಲ',
            'This document has been processed and summarized.': 'ಈ ದಾಖಲೆಯನ್ನು ಪ್ರಕ್ರಿಯಿಸಲಾಗಿದೆ ಮತ್ತು ಸಾರಾಂಶಿಸಲಾಗಿದೆ.',
            'Key elements include': 'ಪ್ರಮುಖ ಅಂಶಗಳು ಒಳಗೊಂಡಿವೆ',
            'Please review the full document for complete details.': 'ಸಂಪೂರ್ಣ ವಿವರಗಳಿಗಾಗಿ ದಯವಿಟ್ಟು ಸಂಪೂರ್ಣ ದಾಖಲೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
            'Document summary': 'ದಾಖಲೆ ಸಾರಾಂಶ',
            'Summary not available': 'ಸಾರಾಂಶ ಲಭ್ಯವಿಲ್ಲ',
            'Processing document': 'ದಾಖಲೆಯನ್ನು ಪ್ರಕ್ರಿಯಿಸಲಾಗುತ್ತಿದೆ',
            'Generating summary': 'ಸಾರಾಂಶವನ್ನು ರಚಿಸಲಾಗುತ್ತಿದೆ',
            'Document analysis complete': 'ದಾಖಲೆ ವಿಶ್ಲೇಷಣೆ ಪೂರ್ಣಗೊಂಡಿದೆ'
        },
        'hi': {
            'This is a mock summary as the AI service is currently unavailable.': 'AI सेवा वर्तमान में अनुपलब्ध होने के कारण यह एक मॉक सारांश है।',
            'Document summary not available': 'दस्तावेज़ सारांश उपलब्ध नहीं है',
            'This document has been processed and summarized.': 'इस दस्तावेज़ को संसाधित और सारांशित किया गया है।',
            'Key elements include': 'प्रमुख तत्वों में शामिल हैं',
            'Please review the full document for complete details.': 'पूर्ण विवरण के लिए कृपया पूर्ण दस्तावेज़ की समीक्षा करें।',
            'Document summary': 'दस्तावेज़ सारांश',
            'Summary not available': 'सारांश उपलब्ध नहीं है',
            'Processing document': 'दस्तावेज़ को संसाधित किया जा रहा है',
            'Generating summary': 'सारांश तैयार किया जा रहा है',
            'Document analysis complete': 'दस्तावेज़ विश्लेषण पूर्ण'
        }
    };

    // Check if we have a specific translation
    if (mockTranslations[langCode] && mockTranslations[langCode][text]) {
        return mockTranslations[langCode][text];
    }

    // For document-specific content, provide a generic translation based on language
    switch (langCode) {
        case 'kn':
            // Simple Kannada translation pattern
            if (text.includes('document')) {
                return 'ದಾಖಲೆಯನ್ನು ಪರಿಶೀಲಿಸಲಾಗಿದೆ ಮತ್ತು ಸಾರಾಂಶಿಸಲಾಗಿದೆ. ಇದರಲ್ಲಿ ಮುಖ್ಯ ಅಂಶಗಳು ಒಳಗೊಂಡಿವೆ.';
            } else if (text.includes('summary')) {
                return 'ಸಾರಾಂಶ ಲಭ್ಯವಿದೆ. ದಯವಿಟ್ಟು ಪೂರ್ಣ ದಾಖಲೆಯನ್ನು ನೋಡಿ.';
            } else if (text.includes('processing')) {
                return 'ದಾಖಲೆಯನ್ನು ಪ್ರಕ್ರಿಯಿಸಲಾಗುತ್ತಿದೆ...';
            }
            return 'ಈ ದಾಖಲೆಯನ್ನು ಪ್ರಕ್ರಿಯಿಸಲಾಗಿದೆ. ಮುಖ್ಯ ಅಂಶಗಳು ಒಳಗೊಂಡಿವೆ.';

        case 'hi':
            // Simple Hindi translation pattern
            if (text.includes('document')) {
                return 'दस्तावेज़ की जांच की गई है और सारांश तैयार किया गया है। इसमें मुख्य तत्व शामिल हैं।';
            } else if (text.includes('summary')) {
                return 'सारांश उपलब्ध है। कृपया पूर्ण दस्तावेज़ देखें।';
            } else if (text.includes('processing')) {
                return 'दस्तावेज़ को संसाधित किया जा रहा है...';
            }
            return 'यह दस्तावेज़ संसाधित किया गया है। मुख्य तत्व शामिल हैं।';

        default:
            // Return original text for English or unknown languages
            return text;
    }
};

module.exports = {
    translateText
};