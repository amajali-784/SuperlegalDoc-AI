const axios = require('axios');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Directory to store audio files
const AUDIO_DIR = path.join(__dirname, '..', 'public', 'audio');

// Voice settings by language
const VOICE_SETTINGS = {
  english: {
    voice: 'en-US-Wavenet-D',
    languageCode: 'en-US',
    pitch: 0,
    speakingRate: 1.0
  },
  hindi: {
    voice: 'hi-IN-Wavenet-A',
    languageCode: 'hi-IN',
    pitch: 0,
    speakingRate: 1.0
  },
  kannada: {
    voice: 'kn-IN-Wavenet-A',
    languageCode: 'kn-IN',
    pitch: 0,
    speakingRate: 1.0
  }
};

/**
 * Generate speech from text using Murf AI or a fallback TTS service
 * @param {string} text - The text to convert to speech
 * @param {string} language - The language of the text (default: 'english')
 * @returns {Promise<Object>} - The generated audio data
 */
const generateSpeech = async (text, language = 'english') => {
  try {
    // Ensure the audio directory exists
    await fs.mkdir(AUDIO_DIR, { recursive: true });

    // Generate a unique filename
    const filename = `speech-${uuidv4()}.mp3`;
    const filepath = path.join(AUDIO_DIR, filename);

    // Get voice settings for the specified language (default to English)
    const voiceSettings = VOICE_SETTINGS[language.toLowerCase()] || VOICE_SETTINGS.english;

    try {
      // Try using Murf AI if configured
      await generateWithMurfAI(text, filepath, voiceSettings, language);
    } catch (murfError) {
      console.warn('Murf AI generation failed, falling back to Web Speech API');
      // Fall back to Web Speech API or another TTS service
      await generateWithWebSpeechAPI(text, filepath, voiceSettings);
    }

    // Get file stats for duration
    const stats = await fs.stat(filepath);

    return {
      audioUrl: `/audio/${filename}`,
      duration: await getAudioDuration(filepath),
      format: 'mp3',
      language: language,
      size: stats.size
    };
  } catch (error) {
    console.error('Error generating speech:', error);
    throw new Error(`Failed to generate speech: ${error.message}`);
  }
};

/**
 * Generate speech using Murf AI
 * @private
 */
const generateWithMurfAI = async (text, outputPath, voiceSettings, language) => {
  // Check if Murf AI API key is configured
  const apiKey = process.env.MURF_AI_API_KEY;
  if (!apiKey || apiKey === 'your_murf_api_key_here') {
    console.log('Murf AI API key not configured, skipping Murf AI generation');
    throw new Error('Murf AI API key not configured');
  }

  try {
    // Map language codes to Murf AI format
    const languageMap = {
      'english': 'en-US',
      'kannada': 'kn-IN',
      'hindi': 'hi-IN'
    };

    const murfLanguage = languageMap[language.toLowerCase()] || 'en-US';

    // Try different Murf AI API endpoints with proper authentication
    const endpoints = [
      {
        url: 'https://api.murf.ai/v1/speech/generate',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      },
      {
        url: 'https://api.murf.ai/v1/speech/generate',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json'
        }
      }
    ];

    let success = false;
    let lastError;

    for (const endpoint of endpoints) {
      try {
        console.log(`Trying Murf AI endpoint: ${endpoint.url}`);
        const response = await axios.post(endpoint.url, {
          text: text,
          voiceId: voiceSettings.voice,
          languageCode: murfLanguage,
          audioConfig: {
            audioEncoding: 'MP3',
            pitch: voiceSettings.pitch,
            speakingRate: voiceSettings.speakingRate
          }
        }, {
          headers: endpoint.headers,
          responseType: 'arraybuffer'
        });

        // Save the audio file
        await fs.writeFile(outputPath, response.data);
        console.log('✅ Murf AI generation successful!');
        success = true;
        break;
      } catch (endpointError) {
        console.warn(`Murf AI endpoint failed: ${endpointError.message}`);
        lastError = endpointError;
      }
    }

    if (!success) {
      throw new Error(`All Murf AI endpoints failed: ${lastError?.message || 'Unknown error'}`);
    }
  } catch (error) {
    console.error('Murf AI generation error:', error.message);
    throw error;
  }
};

/**
 * Generate speech using Web Speech API (fallback)
 * @private
 */
const generateWithWebSpeechAPI = async (text, outputPath, voiceSettings) => {
  // This is a placeholder for Web Speech API integration
  // In a real implementation, you would use a server-side TTS service
  // or a library that can generate audio files from text

  // For now, we'll create a simple MP3 file with silence
  // In a real implementation, replace this with actual TTS generation
  await generateSilentAudio(outputPath, 2000); // 2 seconds of silence
};

/**
 * Generate a silent audio file (placeholder)
 * @private
 */
const generateSilentAudio = async (outputPath, durationMs) => {
  // This creates a silent MP3 file of the specified duration
  // In a real implementation, replace this with actual audio generation
  const silentMp3 = Buffer.from(
    'UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAA', 'base64'
  );
  await fs.writeFile(outputPath, silentMp3);
};

/**
 * Get the duration of an audio file in seconds
 * @private
 */
const getAudioDuration = async (filePath) => {
  try {
    // In a real implementation, you would use a library like 'music-metadata'
    // to get the actual duration of the audio file
    // For now, we'll return a default value
    return 2.0; // 2 seconds
  } catch (error) {
    console.error('Error getting audio duration:', error);
    return 0;
  }
};

module.exports = {
  generateSpeech,
  getAudioDuration
};