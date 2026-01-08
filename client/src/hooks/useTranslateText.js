import { useEffect, useState } from 'react';
import axios from 'axios';

const useTranslateText = (text, language) => {
    const [translatedText, setTranslatedText] = useState(text);

    useEffect(() => {
        const translate = async () => {
            if (!text || language === 'english') {
                setTranslatedText(text);
                return;
            }

            const languageMap = {
                kannada: 'kn',
                hindi: 'hi'
            };

            try {
                const response = await axios.post(
                    'https://libretranslate.de/translate',
                    {
                        q: text,
                        source: 'en',
                        target: languageMap[language],
                        format: 'text'
                    },
                    {
                        headers: { 'Content-Type': 'application/json' }
                    }
                );

                setTranslatedText(response.data.translatedText || text);
            } catch (error) {
                console.error('Translation error:', error);
                setTranslatedText(text);
            }
        };

        translate();
    }, [text, language]);

    return translatedText;
};

export default useTranslateText;