// Murf AI utility functions
const axios = require('axios');
require('dotenv').config();

// Initialize Murf AI configuration
const MURF_API_KEY = process.env.MURF_AI_API_KEY;
const MURF_API_URL = process.env.MURF_API_URL || 'https://api.murf.ai/v1';

/**
 * Generate speech from text using Murf AI
 * @param {string} text - Text to convert to speech
 * @param {string} language - Language code (en, kn, hi, etc.)
 * @param {string} voiceId - Voice ID to use for synthesis
 * @returns {Promise<Object>} - Audio file URL and metadata
 */
const generateSpeech = async (text, language = 'en', voiceId = null) => {
    try {
        // If no API key is configured, return mock data
        if (!MURF_API_KEY || MURF_API_KEY === 'your_murf_api_key_here') {
            console.warn('Murf AI API key not configured, returning mock response');
            return {
                success: true,
                audioUrl: null,
                mock: true,
                message: 'Murf AI API key not configured, using mock response'
            };
        }

        // Determine voice based on language (using correct Murf AI voice IDs)
        const voiceMap = {
            'en': 'Matthew', // Default English voice
            'english': 'Matthew', // English voice
            'kn': 'kn-IN-Wavenet-A', // Kannada voice (fallback)
            'kannada': 'kn-IN-Wavenet-A', // Kannada voice
            'hi': 'hi-IN-kabir', // Hindi voice (as specified by user)
            'hindi': 'hi-IN-kabir'  // Hindi voice
        };

        const selectedVoiceId = voiceId || voiceMap[language] || voiceMap['en'];

        // Determine locale based on language
        const localeMap = {
            'en': 'en-US',
            'english': 'en-US',
            'kn': 'kn-IN',
            'kannada': 'kn-IN',
            'hi': 'hi-IN',
            'hindi': 'hi-IN'
        };

        const locale = localeMap[language] || 'en-US';

        // Prepare request payload - try both formats
        // Format 1: Based on user's example (speech/stream)
        const payloadStream = {
            text: text,
            voiceId: selectedVoiceId,
            model: 'FALCON',
            multiNativeLocale: locale
        };

        // Format 2: Standard API format (speech/generate)
        const payloadGenerate = {
            text: text,
            voice_id: selectedVoiceId,
            format: 'MP3',
            sample_rate: 44100.0
        };

        // Helper function to make API request with different auth methods
        const makeRequest = async (endpoint, payload, authMethod = 'bearer') => {
            const headers = {
                'Content-Type': 'application/json'
            };

            // Set authentication based on method
            if (MURF_API_KEY) {
                if (authMethod === 'bearer') {
                    // Some Murf endpoints expect a bearer token-style auth
                    headers['Authorization'] = `Bearer ${MURF_API_KEY}`;
                    // Also include api-key header to satisfy APIs that require it
                    headers['api-key'] = MURF_API_KEY;
                } else if (authMethod === 'apikey') {
                    // Many Murf examples use an api-key style header
                    headers['api-key'] = MURF_API_KEY;
                } else if (authMethod === 'body') {
                    // Some APIs require API key in body
                    payload.apiKey = MURF_API_KEY;
                }
            }

            return await axios.post(`${MURF_API_URL}${endpoint}`, payload, {
                headers: headers,
                responseType: 'arraybuffer',
                timeout: 30000
            });
        };

        let response;
        let lastError;
        const errors = [];

        // Try different combinations of endpoints, payloads, and auth methods
        const attempts = [
            { endpoint: '/speech/stream', payload: payloadStream, auth: 'bearer', name: 'stream-bearer' },
            { endpoint: '/speech/stream', payload: payloadStream, auth: 'apikey', name: 'stream-apikey' },
            { endpoint: '/speech/generate', payload: payloadGenerate, auth: 'bearer', name: 'generate-bearer' },
            { endpoint: '/speech/generate', payload: payloadGenerate, auth: 'apikey', name: 'generate-apikey' },
            { endpoint: '/speech/generate', payload: { ...payloadGenerate, voiceId: selectedVoiceId }, auth: 'bearer', name: 'generate-voiceId-bearer' },
        ];

        for (const attempt of attempts) {
            try {
                console.log(`Trying ${attempt.name}...`);
                response = await makeRequest(attempt.endpoint, attempt.payload, attempt.auth);
                console.log(`Success with ${attempt.name}!`);
                break; // Success, exit loop
            } catch (error) {
                lastError = error;
                // Parse error response data
                let errorData = error.response?.data;
                if (errorData && Buffer.isBuffer(errorData)) {
                    try {
                        errorData = errorData.toString('utf-8');
                        try {
                            errorData = JSON.parse(errorData);
                        } catch {
                            // Keep as string if not JSON
                        }
                    } catch {
                        errorData = 'Binary data';
                    }
                }

                const errorInfo = {
                    attempt: attempt.name,
                    status: error.response?.status,
                    statusText: error.response?.statusText,
                    message: errorData || error.message,
                    url: error.config?.url
                };
                errors.push(errorInfo);
                console.log(`${attempt.name} failed (${error.response?.status}):`, errorData || error.message);
            }
        }

        // If all attempts failed, throw with detailed error info
        if (!response) {
            console.error('All Murf AI attempts failed. Errors:', errors);
            throw new Error(`Murf AI API failed: ${JSON.stringify(errors)}`);
        }

        // Save the audio file to public directory
        const fs = require('fs').promises;
        const path = require('path');
        const { v4: uuidv4 } = require('uuid');

        const audioDir = path.join(__dirname, '..', 'public', 'audio');
        await fs.mkdir(audioDir, { recursive: true });

        const filename = `speech-${uuidv4()}.mp3`;
        const filepath = path.join(audioDir, filename);

        await fs.writeFile(filepath, response.data);

        const audioUrl = `/audio/${filename}`;

        return {
            success: true,
            audioUrl: audioUrl,
            duration: 0, // Will be calculated if needed
            size: response.data.length || 0
        };
    } catch (error) {
        // Log detailed error information
        console.error('Murf AI speech generation error:', {
            message: error.message,
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data ? (typeof error.response.data === 'string' ? error.response.data : JSON.stringify(error.response.data)) : 'No response data',
            config: {
                url: error.config?.url,
                method: error.config?.method,
                headers: error.config?.headers
            }
        });

        // Return detailed error information
        return {
            success: false,
            error: error.message,
            status: error.response?.status,
            statusText: error.response?.statusText,
            details: error.response?.data || 'No additional details',
            mock: true,
            audioUrl: null
        };
    }
};

/**
 * Get available voices from Murf AI
 * @returns {Promise<Array>} - List of available voices
 */
const getVoices = async () => {
    try {
        if (!MURF_API_KEY || MURF_API_KEY === 'your_murf_api_key_here') {
            return {
                success: true,
                voices: [
                    { id: 'en-US-Wavenet-D', name: 'English (US) - Male', language: 'en-US' },
                    { id: 'kn-IN-Wavenet-A', name: 'Kannada - Female', language: 'kn-IN' },
                    { id: 'hi-IN-Wavenet-D', name: 'Hindi - Male', language: 'hi-IN' }
                ],
                mock: true
            };
        }

        const response = await axios.get(`${MURF_API_URL}/voices`, {
            headers: {
                'Authorization': `Bearer ${MURF_API_KEY}`
            }
        });

        return {
            success: true,
            voices: response.data.voices || []
        };
    } catch (error) {
        console.error('Error fetching Murf AI voices:', error.message);

        // Return mock data on error
        return {
            success: false,
            error: error.message,
            mock: true,
            voices: [
                { id: 'en-US-Wavenet-D', name: 'English (US) - Male', language: 'en-US' },
                { id: 'kn-IN-Wavenet-A', name: 'Kannada - Female', language: 'kn-IN' },
                { id: 'hi-IN-Wavenet-D', name: 'Hindi - Male', language: 'hi-IN' }
            ]
        };
    }
};

module.exports = {
    generateSpeech,
    getVoices
};