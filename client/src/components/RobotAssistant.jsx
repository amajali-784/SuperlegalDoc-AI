import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { getUserCases, getUserDocuments, getAdvocates, createCase } from '../utils/api';

const RobotAssistant = ({ user, onIntentDetected, mode = 'manual' }) => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();
  const [state, setState] = useState('idle'); // idle, listening, thinking, speaking, error
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [mouthPosition, setMouthPosition] = useState(0); // For lip movement animation
  const [expression, setExpression] = useState('neutral'); // facial expression
  const [currentText, setCurrentText] = useState(''); // text being spoken
  const [blinkState, setBlinkState] = useState(false); // for eye blinking
  const [eyeDirection, setEyeDirection] = useState({ x: 0, y: 0 }); // for eye movement
  const recognitionRef = useRef(null);
  const audioContextRef = useRef(null);
  const audioRef = useRef(null); // Reference to audio element
  const animationFrameRef = useRef(null);
  const blinkIntervalRef = useRef(null);
  const eyeMovementIntervalRef = useRef(null);
  const isSpeakingRef = useRef(false); // To prevent echo
  const continuousListeningTimeoutRef = useRef(null);
  const silenceTimeoutRef = useRef(null);
  const lastSpeechTimeRef = useRef(null);

  // Initialize Web Speech API
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = mode === 'automatic'; // Continuous listening in automatic mode
      recognitionRef.current.interimResults = mode === 'automatic'; // Get interim results in automatic mode
      recognitionRef.current.lang = language === 'kannada' ? 'kn-IN' : language === 'hindi' ? 'hi-IN' : 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        const isFinal = event.results[event.results.length - 1].isFinal;
        
        // Stop any ongoing speech when user starts speaking
        if (isSpeakingRef.current && audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
          isSpeakingRef.current = false;
          setState('listening');
          setExpression('listening');
          setCurrentText('');
          // Cancel any ongoing speech synthesis
          if (window.speechSynthesis) {
            window.speechSynthesis.cancel();
          }
        }
        
        if (mode === 'automatic' && !isFinal) {
          // In automatic mode, update transcript for interim results
          setTranscript(transcript);
          lastSpeechTimeRef.current = Date.now();
          
          // Clear silence timeout
          if (silenceTimeoutRef.current) {
            clearTimeout(silenceTimeoutRef.current);
          }
          
          // Set timeout to detect when user stops speaking
          silenceTimeoutRef.current = setTimeout(() => {
            if (transcript.trim()) {
              setState('thinking');
              setExpression('thinking');
              detectIntent(transcript);
            }
          }, 2000); // Wait 2 seconds after last speech
          return;
        }
        
        if (isFinal || mode === 'manual') {
          setTranscript(transcript);
          setState('thinking');
          setIsListening(false);
          setExpression('thinking');

          // Process intent detection
          setTimeout(() => {
            detectIntent(transcript);
          }, 1000);
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        setState('error');
        setIsListening(false);
        setExpression('concerned');
      };

      recognitionRef.current.onend = () => {
        if (mode === 'automatic' && isListening) {
          // In automatic mode, restart listening
          try {
            recognitionRef.current.start();
          } catch (e) {
            // Already started, ignore
          }
        } else if (isListening) {
          setIsListening(false);
          setState('idle');
          setExpression('neutral');
        }
      };
    } else {
      console.warn('Web Speech API is not supported in this browser.');
    }

    // Set up blinking interval
    blinkIntervalRef.current = setInterval(() => {
      setBlinkState(true);
      setTimeout(() => setBlinkState(false), 150);
    }, 3000);

    // Set up eye movement interval
    eyeMovementIntervalRef.current = setInterval(() => {
      setEyeDirection({
        x: Math.random() * 8 - 4,
        y: Math.random() * 4 - 2
      });
    }, 2000);

    // Initialize audio context
    audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();

    // Stop any ongoing speech on mount/refresh
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;
    setState('idle');
    setExpression('neutral');
    setMouthPosition(0);

    // Greet the user only once per day per user in automatic mode (persists across logins)
    const today = new Date().toISOString().slice(0, 10);
    const greetingKey = `robot_greeting_${user?._id || 'guest'}_${mode}_${today}`;
    const hasGreeted = localStorage.getItem(greetingKey);
    
    if (!hasGreeted && mode === 'automatic') {
      setTimeout(() => {
        greetUser();
        localStorage.setItem(greetingKey, 'true');
      }, 1000);
    }

    return () => {
      // Stop speech on unmount/refresh
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      isSpeakingRef.current = false;
      
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (blinkIntervalRef.current) {
        clearInterval(blinkIntervalRef.current);
      }
      if (eyeMovementIntervalRef.current) {
        clearInterval(eyeMovementIntervalRef.current);
      }
      if (continuousListeningTimeoutRef.current) {
        clearTimeout(continuousListeningTimeoutRef.current);
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
    };
  }, [user, language, mode]);

  // Lip sync animation effect - continuous during speech
  useEffect(() => {
    if (state === 'speaking' && isSpeakingRef.current) {
      const animateMouth = () => {
        if (isSpeakingRef.current && state === 'speaking') {
          setMouthPosition(Math.random() * 100);
          animationFrameRef.current = requestAnimationFrame(animateMouth);
        } else {
          if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
          }
        }
      };
      animationFrameRef.current = requestAnimationFrame(animateMouth);
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (state !== 'speaking') {
        setMouthPosition(0);
      }
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [state]);

  const detectIntent = async (text) => {
    // Prevent echo by checking if we're already speaking
    if (isSpeakingRef.current) {
      return;
    }

    // Convert text to lowercase for easier matching
    const lowerText = text.toLowerCase();

    // Navigation intents (in multiple languages)
    const navPatterns = {
      upload: ['upload', 'document', 'summarize', 'summary', 'scan', 'अपलोड', 'दस्तावेज़', 'सारांश', 'अಪ್ಲೋಡ್', 'ದಾಖಲೆ', 'ಸಾರಾಂಶ'],
      caseStatus: ['case status', 'case', 'status', 'प्रकरण', 'स्थिति', 'ಕೇಸ್', 'ಸ್ಥಿತಿ'],
      advocates: ['advocate', 'lawyer', 'connect', 'share', 'वकील', 'advocates', 'ವಕೀಲ', 'ಸಂಪರ್ಕ'],
      history: ['history', 'documents', 'recent', 'इतिहास', 'दस्तावेज़', 'ಇತಿಹಾಸ', 'ದಾಖಲೆಗಳು'],
      recentCases: ['recent cases', 'recent case', 'latest cases', 'latest case', 'ಹಿಂದಿನ ಪ್ರಕರಣಗಳು', 'हाल के मामले'],
      recentHistory: ['recent history', 'recent documents', 'recent files', 'ಹಿಂದಿನ ಇತಿಹಾಸ', 'हाल का इतिहास'],
      searchAdvocates: ['search advocate', 'find advocate', 'look for advocate', 'advocate search', 'ವಕೀಲ ಹುಡುಕಿ', 'वकील खोजें'],
      fileCase: ['file case', 'create case', 'new case', 'प्रकरण दायर', 'ಕೇಸ್ ಫೈಲ್']
    };

    // Check for upload/document intent
    if (navPatterns.upload.some(pattern => lowerText.includes(pattern))) {
      onIntentDetected('summarize');
      const message = language === 'kannada'
        ? 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ದಾಖಲೆಯನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಕ್ಯಾಮರಾ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ'
        : language === 'hindi'
          ? 'कृपया अपना दस्तावेज़ अपलोड करें या कैमरे से स्कैन करें'
          : 'Please upload your document or scan with camera';
      await speak(message);
      setTimeout(() => navigate('/upload'), 2000);
    }
    // Check for recent cases intent
    else if (navPatterns.recentCases.some(pattern => lowerText.includes(pattern))) {
      onIntentDetected('recent-cases');
      await handleRecentCases();
    }
    // Check for recent history intent
    else if (navPatterns.recentHistory.some(pattern => lowerText.includes(pattern))) {
      onIntentDetected('recent-history');
      await handleRecentHistory();
    }
    // Check for search advocates intent
    else if (navPatterns.searchAdvocates.some(pattern => lowerText.includes(pattern))) {
      onIntentDetected('search-advocates');
      await handleSearchAdvocates();
    }
    // Check for file case intent
    else if (navPatterns.fileCase.some(pattern => lowerText.includes(pattern))) {
      onIntentDetected('file-case');
      await handleFileCase();
    }
    // Check for case status intent
    else if (navPatterns.caseStatus.some(pattern => lowerText.includes(pattern))) {
      onIntentDetected('case-status');
      const message = language === 'kannada'
        ? 'ನಿಮ್ಮ ಪ್ರಕರಣದ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ'
        : language === 'hindi'
          ? 'आपके मामले की स्थिति की जांच की जा रही है'
          : 'Checking your case status';
      await speak(message);
      setTimeout(() => navigate('/case-status'), 2000);
    }
    // Check for advocates intent
    else if (navPatterns.advocates.some(pattern => lowerText.includes(pattern))) {
      onIntentDetected('connect-advocate');
      const message = language === 'kannada'
        ? 'ವಕೀಲರೊಂದಿಗೆ ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ'
        : language === 'hindi'
          ? 'वकीलों से जुड़ना'
          : 'Connecting with advocates';
      await speak(message);
      setTimeout(() => navigate('/advocates'), 2000);
    }
    // Check for history intent
    else if (navPatterns.history.some(pattern => lowerText.includes(pattern))) {
      onIntentDetected('history');
      const message = language === 'kannada'
        ? 'ನಿಮ್ಮ ದಾಖಲೆಗಳ ಇತಿಹಾಸವನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ'
        : language === 'hindi'
          ? 'आपके दस्तावेजों का इतिहास दिखाना'
          : 'Showing your document history';
      await speak(message);
      setTimeout(() => navigate('/history'), 2000);
    }
    // Check for page navigation requests in any language
    else if (lowerText.includes('go to') || lowerText.includes('open') || lowerText.includes('show') || 
             lowerText.includes('navigate') || lowerText.includes('take me') || 
             lowerText.includes('ದಾರಿ') || lowerText.includes('ತೆರೆಯಿರಿ') || 
             lowerText.includes('जाओ') || lowerText.includes('खोलो') || lowerText.includes('दिखाओ')) {
      await handleNavigationIntent(text);
    }
    // For legal queries, use the LLM API
    else {
      onIntentDetected('help');
      await handleGeneralQuery(text);
    }

    setState('idle');
    setExpression('neutral');
  };

  // Handle recent cases query
  const handleRecentCases = async () => {
    try {
      setState('thinking');
      setExpression('thinking');
      
      const response = await getUserCases();
      const cases = response.data?.cases || [];
      
      if (cases.length === 0) {
        const message = language === 'kannada'
          ? 'ನೀವು ಇನ್ನೂ ಯಾವುದೇ ಪ್ರಕರಣಗಳನ್ನು ರಚಿಸಿಲ್ಲ'
          : language === 'hindi'
            ? 'आपने अभी तक कोई मामला नहीं बनाया है'
            : 'You have not created any cases yet';
        await speak(message);
        return;
      }
      
      const recentCases = cases.slice(0, 5);
      let message = language === 'kannada'
        ? `ನಿಮ್ಮ ಇತ್ತೀಚಿನ ${recentCases.length} ಪ್ರಕರಣಗಳು: `
        : language === 'hindi'
          ? `आपके हाल के ${recentCases.length} मामले: `
          : `Your recent ${recentCases.length} cases: `;
      
      recentCases.forEach((caseItem, index) => {
        const status = caseItem.status || 'unknown';
        const docName = caseItem.documentId?.filename || 'Unknown document';
        message += language === 'kannada'
          ? `${index + 1}. ${docName}, ಸ್ಥಿತಿ: ${status}. `
          : language === 'hindi'
            ? `${index + 1}. ${docName}, स्थिति: ${status}. `
            : `${index + 1}. ${docName}, status: ${status}. `;
      });
      
      await speak(message);
    } catch (error) {
      console.error('Error fetching recent cases:', error);
      const errorMessage = language === 'kannada'
        ? 'ಪ್ರಕರಣಗಳನ್ನು ಪಡೆಯುವಲ್ಲಿ ದೋಷ'
        : language === 'hindi'
          ? 'मामले प्राप्त करने में त्रुटि'
          : 'Error fetching cases';
      await speak(errorMessage);
    }
  };

  // Handle recent history query
  const handleRecentHistory = async () => {
    try {
      setState('thinking');
      setExpression('thinking');
      
      const response = await getUserDocuments();
      const documents = response.data?.documents || [];
      
      if (documents.length === 0) {
        const message = language === 'kannada'
          ? 'ನೀವು ಇನ್ನೂ ಯಾವುದೇ ದಾಖಲೆಗಳನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿಲ್ಲ'
          : language === 'hindi'
            ? 'आपने अभी तक कोई दस्तावेज़ अपलोड नहीं किया है'
            : 'You have not uploaded any documents yet';
        await speak(message);
        return;
      }
      
      const recentDocs = documents.slice(0, 5);
      let message = language === 'kannada'
        ? `ನಿಮ್ಮ ಇತ್ತೀಚಿನ ${recentDocs.length} ದಾಖಲೆಗಳು: `
        : language === 'hindi'
          ? `आपके हाल के ${recentDocs.length} दस्तावेज़: `
          : `Your recent ${recentDocs.length} documents: `;
      
      recentDocs.forEach((doc, index) => {
        const docName = doc.filename || 'Unknown';
        const docType = doc.docType || 'other';
        message += language === 'kannada'
          ? `${index + 1}. ${docName}, ಪ್ರಕಾರ: ${docType}. `
          : language === 'hindi'
            ? `${index + 1}. ${docName}, प्रकार: ${docType}. `
            : `${index + 1}. ${docName}, type: ${docType}. `;
      });
      
      await speak(message);
    } catch (error) {
      console.error('Error fetching recent history:', error);
      const errorMessage = language === 'kannada'
        ? 'ದಾಖಲೆಗಳನ್ನು ಪಡೆಯುವಲ್ಲಿ ದೋಷ'
        : language === 'hindi'
          ? 'दस्तावेज़ प्राप्त करने में त्रुटि'
          : 'Error fetching documents';
      await speak(errorMessage);
    }
  };

  // Handle search advocates query
  const handleSearchAdvocates = async () => {
    try {
      setState('thinking');
      setExpression('thinking');
      
      const message = language === 'kannada'
        ? 'ವಕೀಲರನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ'
        : language === 'hindi'
          ? 'वकीलों की खोज की जा रही है'
          : 'Searching for advocates';
      await speak(message);
      
      const response = await getAdvocates();
      const advocates = response.data?.advocates || [];
      
      if (advocates.length === 0) {
        const noAdvocatesMessage = language === 'kannada'
          ? 'ಯಾವುದೇ ವಕೀಲರು ಲಭ್ಯವಿಲ್ಲ'
          : language === 'hindi'
            ? 'कोई वकील उपलब्ध नहीं है'
            : 'No advocates available';
        await speak(noAdvocatesMessage);
        return;
      }
      
      const availableMessage = language === 'kannada'
        ? `${advocates.length} ವಕೀಲರು ಲಭ್ಯವಿದ್ದಾರೆ. ವಕೀಲರ ಪುಟಕ್ಕೆ ನಿರ್ದೇಶಿಸಲಾಗುತ್ತಿದೆ`
        : language === 'hindi'
          ? `${advocates.length} वकील उपलब्ध हैं। वकील पृष्ठ पर निर्देशित किया जा रहा है`
          : `${advocates.length} advocates are available. Redirecting to advocates page`;
      await speak(availableMessage);
      
      setTimeout(() => navigate('/advocates'), 2000);
    } catch (error) {
      console.error('Error searching advocates:', error);
      const errorMessage = language === 'kannada'
        ? 'ವಕೀಲರನ್ನು ಹುಡುಕುವಲ್ಲಿ ದೋಷ'
        : language === 'hindi'
          ? 'वकीलों को खोजने में त्रुटि'
          : 'Error searching advocates';
      await speak(errorMessage);
    }
  };

  // Handle file case query
  const handleFileCase = async () => {
    try {
      setState('thinking');
      setExpression('thinking');
      
      const message = language === 'kannada'
        ? 'ಪ್ರಕರಣವನ್ನು ರಚಿಸಲು, ದಯವಿಟ್ಟು ವಕೀಲರ ಪುಟಕ್ಕೆ ಹೋಗಿ ಮತ್ತು ವಕೀಲರನ್ನು ಆಯ್ಕೆ ಮಾಡಿ'
        : language === 'hindi'
          ? 'मामला दायर करने के लिए, कृपया वकील पृष्ठ पर जाएं और वकील चुनें'
          : 'To file a case, please go to the advocates page and select an advocate';
      await speak(message);
      
      setTimeout(() => navigate('/advocates'), 2000);
    } catch (error) {
      console.error('Error handling file case:', error);
    }
  };

  // Handle navigation intent
  const handleNavigationIntent = async (text) => {
    const lowerText = text.toLowerCase();
    
    // Map navigation keywords to routes
    const navMap = {
      'upload': '/upload',
      'document': '/upload',
      'case': '/case-status',
      'status': '/case-status',
      'advocate': '/advocates',
      'lawyer': '/advocates',
      'history': '/history',
      'dashboard': user?.role === 'advocate' ? '/advocate/dashboard' : '/dashboard',
      'profile': '/profile',
      'अपलोड': '/upload',
      'दस्तावेज़': '/upload',
      'प्रकरण': '/case-status',
      'वकील': '/advocates',
      'इतिहास': '/history',
      'ದಾಖಲೆ': '/upload',
      'ಕೇಸ್': '/case-status',
      'ವಕೀಲ': '/advocates',
      'ಇತಿಹಾಸ': '/history'
    };
    
    for (const [keyword, route] of Object.entries(navMap)) {
      if (lowerText.includes(keyword)) {
        const message = language === 'kannada'
          ? 'ನಿರ್ದೇಶಿಸಲಾಗುತ್ತಿದೆ'
          : language === 'hindi'
            ? 'निर्देशित किया जा रहा है'
            : 'Redirecting';
        await speak(message);
        setTimeout(() => navigate(route), 1000);
        return;
      }
    }
    
    // Default: ask for clarification
    const clarificationMessage = language === 'kannada'
      ? 'ದಯವಿಟ್ಟು ನಿರ್ದಿಷ್ಟ ಪುಟವನ್ನು ನಿರ್ದಿಷ್ಟಪಡಿಸಿ'
      : language === 'hindi'
        ? 'कृपया विशिष्ट पृष्ठ निर्दिष्ट करें'
        : 'Please specify the specific page';
    await speak(clarificationMessage);
  };

  const handleGeneralQuery = async (query) => {
    try {
      setState('thinking');
      setExpression('thinking');

      // Call the LLM API (as referenced in AIAssistancePage.js)
      const apiKey = process.env.REACT_APP_GROQ_API_KEY;
      if (!apiKey) {
        throw new Error('Groq API key is not configured');
      }

      // Check if query is legal-related
      const lowerQuery = query.toLowerCase();
      const legalKeywords = ['law', 'legal', 'act', 'court', 'judge', 'lawyer', 'advocate', 'case', 'contract', 
        'property', 'marriage', 'divorce', 'criminal', 'civil', 'constitution', 'ipc', 'crpc', 'evidence', 
        'right', 'duty', 'article', 'section', 'rule', 'regulation', 'statute', 'complaint', 'petition', 
        'bail', 'trial', 'hearing', 'judgment', 'verdict', 'order', 'penalty', 'fine', 'punishment', 
        'offense', 'crime', 'violation', 'compliance', 'gst', 'tax', 'consumer', 'employment', 'labor', 
        'family', 'property', 'rental', 'bank', 'loan', 'insurance', 'admission', 'funding', 'terms', 'agreement'];
      
      const isLegalQuery = legalKeywords.some(keyword => lowerQuery.includes(keyword));
      
      if (!isLegalQuery) {
        const errorMessage = language === 'kannada'
          ? 'ನಾನು ಕೇವಲ ಭಾರತೀಯ ಕಾನೂನು ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸುತ್ತೇನೆ. ದಯವಿಟ್ಟು ಕಾನೂನು ಸಂಬಂಧಿತ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ'
          : language === 'hindi'
            ? 'मैं केवल भारतीय कानूनी प्रश्नों का उत्तर देता हूं। कृपया कानूनी प्रश्न पूछें'
            : 'I only answer Indian legal queries. Please ask legal questions';
        await speak(errorMessage);
        return;
      }

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [
            {
              role: "system",
              content: "You are a specialized Indian legal assistant. You MUST ONLY answer questions related to Indian law, legal procedures, Indian legal acts, regulations, and legal concepts. If a question is NOT related to Indian law or legal matters, politely decline and redirect the user to ask legal questions. Always reference specific Indian laws, acts, and sections when relevant. Always include a disclaimer that this is general information, not legal advice. Focus on Indian Constitution, IPC, CrPC, Indian Contract Act, Property Law, Family Law, Labor Law, Consumer Law, Tax Law, and other Indian legal frameworks."
            },
            {
              role: "user",
              content: query
            }
          ],
          temperature: 1,
          max_tokens: 1024,
          top_p: 1,
          stream: false
        })
      });

      const data = await response.json();
      if (data.choices && data.choices.length > 0) {
        const answer = data.choices[0].message.content;
        // Speak the answer using text-to-speech
        await speak(answer);
      } else {
        const errorMessage = language === 'kannada'
          ? 'ಕ್ಷಮಿಸಿ, ನನಗೆ ಸ್ಪष್ಟ ಉತ್ತರ ಕೊಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ'
          : language === 'hindi'
            ? 'क्षमा करें, मुझे स्पष्ट उत्तर देने में सक्षम नहीं हूँ'
            : 'Sorry, I am unable to provide a clear answer';
        await speak(errorMessage);
      }
    } catch (error) {
      console.error('Error calling LLM API:', error);
      const errorMessage = language === 'kannada'
        ? 'ಕ್ಷಮಿಸಿ, ನನಗೆ ಸ್ಪष್ಟ ಉತ್ತರ ಕೊಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ'
        : language === 'hindi'
          ? 'क्षमा करें, मुझे स्पष्ट उत्तर देने में सक्षम नहीं हूँ'
          : 'Sorry, I am unable to provide a clear answer';
      await speak(errorMessage);
    } finally {
      setState('idle');
      setExpression('neutral');
    }
  };

  const handleSummarizeIntent = async () => {
    const message = language === 'kannada'
      ? 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ದಾಖಲೆಯನ್ನು ಅಪ್ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ಕ್ಯಾಮರಾ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ'
      : language === 'hindi'
        ? 'कृपया अपना दस्तावेज़ अपलोड करें या कैमरे से स्कैन करें'
        : 'Please upload your document or scan with camera';

    await speak(message);
    // Navigate to upload page after speaking
    setTimeout(() => {
      navigate('/upload');
    }, 2000);
  };

  const speakHelp = async () => {
    const helpMessage = language === 'kannada'
      ? 'ನಾನು ನಿಮ್ಮ ಕಾನೂನು ದಾಖಲೆಗಳನ್ನು ಸಾರಾಂಶಿಸಲು, ಹಿಸ್ಟೊರಿ ತೋರಿಸಲು, ಕೇಸ್ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಲು ಮತ್ತು ಅಭ್ಯರ್ಥಿಯೊಂದಿಗೆ ಸಂಪರ್ಕಿಸಲು ಸಹಾಯ ಮಾಡಬಹುದು. ನೀವು ಏನು ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?'
      : language === 'hindi'
        ? 'मैं आपके कानूनी दस्तावेज़ों का सारांश करने, इतिहास दिखाने, मामले की स्थिति की जांच करने और वकील से जुड़ने में आपकी मदद कर सकता हूँ। आप क्या करना चाहेंगे?'
        : 'I can help you summarize your legal documents, show history, check case status, and connect with advocates. What would you like to do?';

    await speak(helpMessage);
  };

  const greetUser = async () => {
    // Prevent echo by checking if we're already speaking
    if (isSpeakingRef.current) {
      return;
    }

    // Initial greeting message based on language
    const greeting = language === 'kannada'
      ? `ಹಲೋ, ${user?.name}. ನನ್ನನ್ನು ಸುಪರ್ ಲೀಗಲ್ ಡಾಕ್ ಎಐ ಎಂದು ಕರೆಯಲಾಗುತ್ತದೆ. ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು? ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಸಾರಾಂಶಿಸಲು, ಹಿಸ್ಟೊರಿ ತೋರಿಸಲು, ಕೇಸ್ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಲು ಮತ್ತು ಅಭ್ಯರ್ಥಿಯೊಂದಿಗೆ ಸಂಪರ್ಕಿಸಲು ನಾನು ಸಹಾಯ ಮಾಡಬಹುದು.`
      : language === 'hindi'
        ? `हैलो, ${user?.name}. मैं सुपरलीगलडॉक एआई हूँ। मैं आपकी आज कैसे मदद कर सकता हूँ? मैं आपके कानूनी दस्तावेजों का सारांश करने, इतिहास दिखाने, मामले की स्थिति की जांच करने और वकील से जुड़ने में आपकी मदद कर सकता हूँ।`
        : `Hello, ${user?.name}. I'm SuperLegalDoc AI. How can I help you today? I can help you summarize your legal documents, show history, check case status, and connect with advocates.`;

    await speak(greeting);
  };

  const speak = async (text) => {
    // Stop any existing speech before starting new one
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    isSpeakingRef.current = false;

    return new Promise((resolve) => {
      try {
        isSpeakingRef.current = true;
        setState('speaking');
        setExpression('happy');
        setCurrentText(text);

        // Use Murf AI TTS with HTTP streaming
        const apiKey = process.env.REACT_APP_MURF_API_KEY;
        if (!apiKey) {
          console.error('Murf API key is not configured');
          // Fallback to Web Speech API
          fallbackToWebSpeech(text, resolve);
          return;
        }

        // Use HTTP streaming instead of WebSocket to avoid connection issues
        const url = 'https://api.murf.ai/v1/speech/stream';
        const data = {
          text: text,
          voiceId: "hi-IN-kabir",
          multiNativeLocale: language === 'kannada' ? 'kn-IN' : language === 'hindi' ? 'hi-IN' : 'en-US',
          model: "FALCON",
          format: "MP3",
          sampleRate: 24000,
          channelType: "MONO"
        };

        fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'api-key': apiKey
          },
          body: JSON.stringify(data)
        })
          .then(response => response.blob())
          .then(blob => {
            // Create object URL for the audio blob
            const audioUrl = URL.createObjectURL(blob);

            // Clean up any existing audio
            if (audioRef.current) {
              audioRef.current.pause();
              audioRef.current = null;
            }

            // Create new audio element
            audioRef.current = new Audio(audioUrl);

            let mouthInterval = null;

            audioRef.current.onplay = () => {
              // Ensure state reflects speaking during playback
              setState('speaking');
              setExpression('happy');
              if (mouthInterval) clearInterval(mouthInterval);
              mouthInterval = setInterval(() => {
                if (isSpeakingRef.current && audioRef.current && !audioRef.current.paused) {
                  setMouthPosition(Math.random() * 100);
                }
              }, 80);
            };

            audioRef.current.onended = () => {
              // Keep mouth movement until speech fully ends
              setTimeout(() => {
                setState('idle');
                setExpression('neutral');
                setCurrentText('');
                setMouthPosition(0);
                isSpeakingRef.current = false;
                if (mouthInterval) clearInterval(mouthInterval);
                URL.revokeObjectURL(audioUrl); // Clean up
                resolve();
              }, 200); // Small delay to ensure smooth transition
            };

            audioRef.current.onerror = (error) => {
              console.error('Audio playback error:', error);
              setState('error');
              setExpression('concerned');
              setCurrentText('');
              setMouthPosition(0);
              isSpeakingRef.current = false;
              if (mouthInterval) clearInterval(mouthInterval);
              URL.revokeObjectURL(audioUrl); // Clean up
              resolve();
            };

            // Play the audio
            audioRef.current.play().catch(error => {
              console.error('Audio play error:', error);
              fallbackToWebSpeech(text, resolve);
            });
          })
          .catch(error => {
            console.error('Murf API error:', error);
            fallbackToWebSpeech(text, resolve);
          });
      } catch (error) {
        console.error('Error in speak function:', error);
        isSpeakingRef.current = false;
        fallbackToWebSpeech(text, resolve);
      }
    });
  };

  const fallbackToWebSpeech = (text, resolve) => {
    try {
      // Clean up any existing audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'kannada' ? 'kn-IN' : language === 'hindi' ? 'hi-IN' : 'en-US';

      utterance.onend = () => {
        // Keep mouth movement until speech fully ends
        setTimeout(() => {
          setState('idle');
          setExpression('neutral');
          setCurrentText('');
          setMouthPosition(0);
          isSpeakingRef.current = false;
          resolve();
        }, 200); // Small delay to ensure smooth transition
      };

      utterance.onerror = (event) => {
        console.error('Web Speech synthesis error', event);
        setState('error');
        setExpression('concerned');
        setCurrentText('');
        setMouthPosition(0);
        isSpeakingRef.current = false;
        resolve();
      };

      // Monitor speech progress for mouth animation
      utterance.onboundary = () => {
        if (isSpeakingRef.current) {
          setMouthPosition(Math.random() * 100);
        }
      };

      window.speechSynthesis.speak(utterance);
      
      // Continuous mouth animation during speech
      const mouthAnimationInterval = setInterval(() => {
        if (isSpeakingRef.current && window.speechSynthesis.speaking) {
          setMouthPosition(Math.random() * 100);
        } else {
          clearInterval(mouthAnimationInterval);
        }
      }, 100);
    } catch (error) {
      console.error('Error in fallback speech:', error);
      setState('error');
      setExpression('concerned');
      setCurrentText('');
      isSpeakingRef.current = false;
      resolve();
    }
  };

  const toggleListening = () => {
    // Prevent toggling while speaking
    if (state === 'speaking') {
      return;
    }

    if (isListening) {
      // Stop listening
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      setState('idle');
      setExpression('neutral');
      
      // Clear timeouts
      if (continuousListeningTimeoutRef.current) {
        clearTimeout(continuousListeningTimeoutRef.current);
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
      }
    } else {
      // Start listening
      setTranscript('');
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsListening(true);
          setState('listening');
          setExpression('listening');
          
          // In automatic mode, keep listening continuously
          if (mode === 'automatic') {
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;
          }
        } catch (e) {
          console.error('Error starting recognition:', e);
        }
      }
    }
  };

  // Get animation based on state and expression
  const getRobotAnimation = () => {
    // Calculate mouth height based on speech animation
    const mouthHeight = state === 'speaking' ? 8 + (mouthPosition / 100) * 12 : 4;

    // Eye position based on eyeDirection state
    const eyeStyle = {
      transform: `translate(${eyeDirection.x}px, ${eyeDirection.y}px)`
    };

    // Eyebrow position for different expressions
    let leftEyebrowStyle = {};
    let rightEyebrowStyle = {};

    switch (expression) {
      case 'happy':
        leftEyebrowStyle = { transform: 'rotate(-15deg)' };
        rightEyebrowStyle = { transform: 'rotate(15deg)' };
        break;
      case 'thinking':
        leftEyebrowStyle = { transform: 'rotate(-25deg)' };
        rightEyebrowStyle = { transform: 'rotate(5deg)' };
        break;
      case 'concerned':
        leftEyebrowStyle = { transform: 'rotate(20deg)' };
        rightEyebrowStyle = { transform: 'rotate(-20deg)' };
        break;
      case 'listening':
        leftEyebrowStyle = { transform: 'rotate(-10deg)' };
        rightEyebrowStyle = { transform: 'rotate(10deg)' };
        break;
      default:
        leftEyebrowStyle = { transform: 'rotate(-5deg)' };
        rightEyebrowStyle = { transform: 'rotate(5deg)' };
    }

    return (
      <div className="relative flex justify-center items-center h-full">
        <div className="w-full h-full relative flex items-center justify-center">
          {/* Human Advocate Head and Upper Body */}
          <div className="relative">
            {/* Realistic Male Face Shape */}
            <div className="relative w-32 h-40 bg-gradient-to-b from-[#F9D1B7] to-[#E8B899] rounded-t-[60%] rounded-b-[40%] mx-auto">
              {/* Professional Hair - Improved Realistic Male Style */}
              <div className="absolute -top-5 left-0 w-full">
                {/* Hair Sides - More natural look */}
                <div className="absolute top-2 left-0 w-5 h-8 bg-[#2C1810] rounded-r-full"></div>
                <div className="absolute top-2 right-0 w-5 h-8 bg-[#2C1810] rounded-l-full"></div>
                {/* Hair Top - More volume and natural flow */}
                <div className="absolute top-0 left-3 w-26 h-5 bg-[#2C1810] rounded-t-full"></div>
                {/* Hair Front - Natural hairline */}
                <div className="absolute top-3 left-5 w-3 h-3 bg-[#2C1810] rounded-full"></div>
                <div className="absolute top-2 left-7 w-4 h-4 bg-[#2C1810] rounded-full"></div>
                <div className="absolute top-3 right-8 w-4 h-4 bg-[#2C1810] rounded-full"></div>
                <div className="absolute top-4 right-5 w-3 h-3 bg-[#2C1810] rounded-full"></div>
                {/* Hair Part - More realistic part */}
                <div className="absolute top-1 left-1/2 transform -translate-x-1/2 w-12 h-2 bg-[#F9D1B7] rounded-full"></div>
              </div>

              {/* Face features container - properly aligned */}
              <div className="absolute top-16 left-1/2 transform -translate-x-1/2 w-20">
                {/* Eyebrows - Dynamic based on expression */}
                <div className="absolute -top-3 -left-5 w-5 h-1 bg-[#2C1810] rounded-full" style={leftEyebrowStyle}></div>
                <div className="absolute -top-3 -right-5 w-5 h-1 bg-[#2C1810] rounded-full" style={rightEyebrowStyle}></div>

                {/* Eyes with blinking and movement */}
                <div className="absolute top-0 -left-5 w-5 h-6 bg-white rounded-full">
                  {blinkState ? (
                    <div className="w-full h-1 bg-[#1A0F08] rounded-full mt-2"></div>
                  ) : (
                    <div className="absolute top-2 left-1 w-2 h-2 bg-[#1A0F08] rounded-full" style={eyeStyle}></div>
                  )}
                </div>
                <div className="absolute top-0 -right-5 w-5 h-6 bg-white rounded-full">
                  {blinkState ? (
                    <div className="w-full h-1 bg-[#1A0F08] rounded-full mt-2"></div>
                  ) : (
                    <div className="absolute top-2 left-1 w-2 h-2 bg-[#1A0F08] rounded-full" style={eyeStyle}></div>
                  )}
                </div>

                {/* Nose - Realistic male shape */}
                <div className="absolute top-8 left-1/2 transform -translate-x-1/2 w-4 h-6 bg-[#E0B494] rounded-b-full">
                  <div className="absolute top-4 left-1/2 transform -translate-x-1/2 w-2 h-3 bg-[#D8A888] rounded-full"></div>
                </div>

                {/* Mouth - properly aligned and animated */}
                <div className="absolute top-16 left-1/2 transform -translate-x-1/2">
                  {state === 'speaking' ? (
                    // Animated mouth for speaking with teeth
                    <div className="relative">
                      <div
                        className="bg-[#E30613] rounded-b-full transition-all duration-75"
                        style={{ width: '20px', height: `${mouthHeight}px` }}
                      ></div>
                      {mouthHeight > 12 && (
                        <div className="absolute top-1 left-1/2 transform -translate-x-1/2 flex space-x-0.5">
                          <div className="w-0.5 h-1.5 bg-white"></div>
                          <div className="w-0.5 h-1.5 bg-white"></div>
                          <div className="w-0.5 h-1.5 bg-white"></div>
                          <div className="w-0.5 h-1.5 bg-white"></div>
                        </div>
                      )}
                    </div>
                  ) : expression === 'happy' ? (
                    // Smile for happy expression
                    <div className="w-12 h-6 border-b-4 border-[#E30613] rounded-b-full"></div>
                  ) : expression === 'thinking' ? (
                    // Straight mouth for thinking
                    <div className="w-10 h-1 bg-[#E30613] rounded-full"></div>
                  ) : expression === 'concerned' ? (
                    // Frown for concerned expression
                    <div className="w-10 h-1 bg-[#E30613] rounded-t-full"></div>
                  ) : expression === 'listening' ? (
                    // Slightly open mouth for listening
                    <div className="w-8 h-4 bg-[#E30613] rounded-full"></div>
                  ) : (
                    // Neutral closed mouth
                    <div className="w-10 h-1 bg-[#E30613] rounded-full"></div>
                  )}
                </div>
              </div>

              {/* Ears */}
              <div className="absolute top-20 -left-1 w-3 h-5 bg-[#F9D1B7] rounded-full"></div>
              <div className="absolute top-20 -right-1 w-3 h-5 bg-[#F9D1B7] rounded-full"></div>

              {/* Jaw line for realistic male look */}
              <div className="absolute top-32 left-5 w-22 h-2 bg-[#E8B899] rounded-b-full"></div>
            </div>

            {/* Neck */}
            <div className="w-10 h-6 bg-[#F9D1B7] mx-auto"></div>

            {/* Formal Black Suit with Legal Robe */}
            <div className="w-40 h-32 mx-auto relative">
              {/* Black Blazer */}
              <div className="absolute top-0 left-0 w-full h-20 bg-gray-900 rounded-lg"></div>

              {/* Black Waistcoat (Vest) */}
              <div className="absolute top-5 left-3 w-34 h-14 bg-gray-800 rounded-md"></div>

              {/* White Shirt with High Stiff Collar */}
              <div className="absolute top-3 left-5 w-30 h-16 bg-white rounded-sm">
                {/* High Stiff Collar */}
                <div className="absolute -top-1 left-0 w-full h-5 bg-white border border-gray-300 rounded-t-sm"></div>
              </div>

              {/* Legal Robe/Gown over shoulders */}
              <div className="absolute top-0 left-0 w-full h-26">
                {/* Left shoulder robe */}
                <div className="absolute top-0 left-0 w-16 h-22 bg-gray-900 rounded-r-full"></div>
                {/* Right shoulder robe */}
                <div className="absolute top-0 right-0 w-16 h-22 bg-gray-900 rounded-l-full"></div>
                {/* Center back robe */}
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-20 h-26 bg-gray-900 rounded-b-full"></div>
              </div>

              {/* Hands */}
              <div className="absolute top-16 left-0 w-6 h-12 bg-[#F9D1B7] rounded-full"></div>
              <div className="absolute top-16 right-0 w-6 h-12 bg-[#F9D1B7] rounded-full">
                {/* Wristwatch on left hand */}
                <div className="absolute top-7 -left-1 w-5 h-5 rounded-full border border-gray-700 bg-gray-200"></div>
              </div>
            </div>
          </div>
        </div>

        {/* State indicators */}
        {state === 'listening' && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-40 h-40 border-4 border-blue-300 rounded-full animate-ping opacity-75"></div>
        )}

        {state === 'thinking' && (
          <>
            <div className="absolute top-3 right-3 w-3 h-3 bg-blue-200 rounded-full animate-bounce"></div>
            <div className="absolute top-0 right-6 w-5 h-5 bg-blue-200 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            <div className="absolute -top-1 right-3 w-2 h-2 bg-blue-200 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-4 h-full w-full flex flex-col">
      {/* Language Selector */}
      <div className="flex justify-end mb-2">
        <select
          value={language}
          onChange={(e) => changeLanguage(e.target.value)}
          className="block pl-2 pr-8 py-1 text-sm border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 rounded-md"
        >
          <option value="english">English</option>
          <option value="kannada">ಕನ್ನಡ</option>
          <option value="hindi">हिंदी</option>
        </select>
      </div>

      <div className="text-center mb-3">
        <h2 className="text-xl font-bold text-gray-800">{t('aiLegalAssistance')}</h2>
        <p className="text-gray-600 text-sm">{t('yourAIPoweredLegalAssistant')}</p>
      </div>

      <div className="flex flex-col items-center flex-grow">
        {/* Human Advocate Animation - fills available space */}
        <div className="mb-3 flex-grow w-full flex items-center justify-center">
          {getRobotAnimation()}
        </div>

        {/* Status Indicator */}
        <div className="mb-3">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${state === 'idle' ? 'bg-gray-200 text-gray-800' :
            state === 'listening' ? 'bg-blue-200 text-blue-800' :
              state === 'thinking' ? 'bg-purple-200 text-purple-800' :
                state === 'speaking' ? 'bg-green-200 text-green-800' :
                  'bg-red-200 text-red-800'
            }`}>
            {state.charAt(0).toUpperCase() + state.slice(1)}
          </span>
        </div>

        {/* Voice Controls */}
        <div className="mb-3">
          <button
            onClick={toggleListening}
            disabled={state === 'speaking'} // Disable while speaking
            className={`flex items-center justify-center w-12 h-12 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-1 ${isListening
              ? 'bg-red-500 hover:bg-red-600 focus:ring-red-500'
              : 'bg-blue-500 hover:bg-blue-600 focus:ring-blue-500'
              } ${state === 'speaking' ? 'opacity-50 cursor-not-allowed' : 'text-white'}`}
          >
            {isListening ? (
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
              </svg>
            ) : (
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
            )}
          </button>
          <p className="mt-1 text-xs text-gray-600">
            {isListening ? t('listening') : t('clickToSpeak')}
          </p>
        </div>

        {/* Hidden transcript - not displayed but still used for debugging */}
        {transcript && (
          <div className="hidden">
            <p>"{transcript}"</p>
          </div>
        )}

        {/* Hidden text being spoken - not displayed but still used for debugging */}
        {currentText && (
          <div className="hidden">
            <p>"{currentText}"</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RobotAssistant;