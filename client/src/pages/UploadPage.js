import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadDocument, runForensicAnalysis, getDocumentById, generateMurfVoice, getDocumentFile } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const UploadPage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage(); // Get current language
  const [selectedLanguage, setSelectedLanguage] = useState(language); // Track selected language
  const [file, setFile] = useState(null);
  const [docType, setDocType] = useState('rental');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [forensicStatus, setForensicStatus] = useState('pending'); // pending, processing, complete, error
  const [documentData, setDocumentData] = useState(null);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');
  const [pictogram, setPictogram] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const audioRef = useRef(null);
  const [audioUrl, setAudioUrl] = useState('');
  const utteranceRef = useRef(null);

  // Clean up audio on component unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
      // Clean up Web Speech API
      if (utteranceRef.current && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
    };
  }, [audioUrl]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError('');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      setError('');
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  // Function to stop audio playback
  const stopAudio = () => {
    // Stop HTML5 audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    // Stop Web Speech API
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }

    setIsPlaying(false);
  };

  // Function to get language code for speech synthesis
  const getSpeechLanguageCode = (lang) => {
    const languageMap = {
      'english': 'en-US',
      'kannada': 'kn-IN',
      'hindi': 'hi-IN'
    };
    return languageMap[lang] || 'en-US';
  };

  // Function to toggle audio playback
  const toggleAudio = () => {
    if (!summary) return;

    if (isPlaying) {
      stopAudio();
    } else {
      // Stop any ongoing audio
      stopAudio();

      // If we have a Murf AI audio URL, use HTML5 audio
      if (audioUrl) {
        audioRef.current = new Audio(audioUrl);
        audioRef.current.onplay = () => setIsPlaying(true);
        audioRef.current.onended = () => setIsPlaying(false);
        audioRef.current.onerror = () => {
          setIsPlaying(false);
          // Fallback to Web Speech API on error
          speakSummaryWithWebSpeech();
        };

        // Play audio
        audioRef.current.play().catch(error => {
          console.error('Audio playback error:', error);
          setIsPlaying(false);
          // Fallback to Web Speech API on error
          speakSummaryWithWebSpeech();
        });
      } else {
        // Fallback to Web Speech API
        speakSummaryWithWebSpeech();
      }
    }
  };

  // Function to speak summary using Web Speech API
  const speakSummaryWithWebSpeech = () => {
    if (!summary) return;

    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      // Create new utterance
      utteranceRef.current = new SpeechSynthesisUtterance(summary);
      utteranceRef.current.lang = getSpeechLanguageCode(selectedLanguage);
      utteranceRef.current.rate = 1.0;
      utteranceRef.current.pitch = 1.0;
      utteranceRef.current.volume = 1.0;

      utteranceRef.current.onstart = () => setIsPlaying(true);
      utteranceRef.current.onend = () => setIsPlaying(false);
      utteranceRef.current.onerror = () => setIsPlaying(false);

      window.speechSynthesis.speak(utteranceRef.current);
    } else {
      console.warn('Web Speech API not supported in this browser');
      alert('Text-to-speech is not supported in your browser. Please try a modern browser like Chrome or Edge.');
    }
  };

  // Function to download the original document as PDF
  const downloadDocumentAsPDF = async () => {
    if (!documentData) return;

    try {
      const response = await getDocumentFile(documentData._id);

      // Create a Blob from the response data
      const blob = new Blob([response.data], { type: 'application/pdf' });

      // Create download link
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${documentData.filename.replace(/\.[^/.]+$/, "")}.pdf`;
      document.body.appendChild(a);
      a.click();

      // Clean up
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading document:', error);
      setError('Failed to download document');
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    if (!docType) {
      setError('Please select a document type');
      return;
    }

    setIsUploading(true);
    setError('');
    setUploadProgress(0);
    setForensicStatus('processing');
    setSummary('');
    setAudioUrl('');

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('document', file);
      formData.append('docType', docType);
      formData.append('language', selectedLanguage); // Send language preference

      // Upload document
      const response = await uploadDocument(formData);
      console.log('Upload response:', response.data);

      if (response.data.success) {
        const uploadedDocument = response.data.document;
        setDocumentData(uploadedDocument);

        // Poll for document processing completion
        const pollForProcessing = async () => {
          try {
            const pollResponse = await getDocumentById(uploadedDocument._id);
            const updatedDocument = pollResponse.data;

            // Update document data
            setDocumentData(updatedDocument);

            // Check document status and update UI accordingly
            if (updatedDocument.status === 'ready' || updatedDocument.status === 'forensic-checked') {
              // Processing complete, document is fully processed including forensic, OCR, and AI
              setForensicStatus('complete');

              // Extract summary text based on selected language
              let summaryText = '';
              const translatedText = updatedDocument.summary?.translatedText;

              // Handle Map or object structure
              if (translatedText) {
                if (translatedText instanceof Map) {
                  // It's a Map
                  summaryText = translatedText.get(selectedLanguage) || translatedText.get('english') || '';
                } else if (typeof translatedText === 'object') {
                  // It's an object
                  summaryText = translatedText[selectedLanguage] || translatedText.english || '';
                } else if (typeof translatedText === 'string') {
                  // It's a string (legacy)
                  summaryText = translatedText;
                }
              }

              // Fallback to English summary if no translation found
              if (!summaryText) {
                summaryText = updatedDocument.summary?.overview ||
                  updatedDocument.summary?.fullText ||
                  'Document summary not available';
              }

              setSummary(summaryText);

              // Generate Murf AI voice for the summary in the selected language
              try {
                const voiceResponse = await generateMurfVoice(uploadedDocument._id, summaryText, selectedLanguage);
                if (voiceResponse.data.success) {
                  if (voiceResponse.data.audioUrl) {
                    setAudioUrl(voiceResponse.data.audioUrl);
                  }
                }
              } catch (voiceError) {
                console.error('Murf AI voice generation error:', voiceError);
                // Will fallback to Web Speech API when playing
              }
            } else if (updatedDocument.status === 'error') {
              // Processing failed
              setForensicStatus('error');
            } else {
              // Still processing, poll again
              setTimeout(pollForProcessing, 3000);
            }
          } catch (pollError) {
            console.error('Polling error:', pollError);
            setForensicStatus('error');
          }
        };

        // Start polling for processing completion
        setTimeout(pollForProcessing, 3000);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError(err.response?.data?.msg || 'Failed to upload document');
      setForensicStatus('error');
    } finally {
      setIsUploading(false);
    }
  };

  // Handle page leave - stop audio
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (isPlaying) {
        stopAudio();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isPlaying]);

  // Handle navigation away - stop audio
  useEffect(() => {
    // This is a simplified approach - in a real app, you might need to use a more robust solution
    const handleNavigationAway = () => {
      if (isPlaying) {
        stopAudio();
      }
    };

    // Store original pushState to detect navigation
    const originalPushState = window.history.pushState;
    window.history.pushState = function () {
      handleNavigationAway();
      return originalPushState.apply(this, arguments);
    };

    // Store original replaceState to detect navigation
    const originalReplaceState = window.history.replaceState;
    window.history.replaceState = function () {
      handleNavigationAway();
      return originalReplaceState.apply(this, arguments);
    };

    // Handle browser back/forward buttons
    const handlePopState = () => {
      handleNavigationAway();
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isPlaying]);

  // Update summary when language changes
  useEffect(() => {
    if (documentData && documentData.summary) {
      let summaryText = '';
      const translatedText = documentData.summary.translatedText;

      // Handle Map or object structure
      if (translatedText) {
        if (translatedText instanceof Map) {
          summaryText = translatedText.get(selectedLanguage) || translatedText.get('english') || '';
        } else if (typeof translatedText === 'object') {
          summaryText = translatedText[selectedLanguage] || translatedText.english || '';
        } else if (typeof translatedText === 'string') {
          summaryText = translatedText;
        }
      }

      // Fallback to English summary if no translation found
      if (!summaryText) {
        summaryText = documentData.summary.overview ||
          documentData.summary.fullText ||
          'Document summary not available';
      }

      setSummary(summaryText);

      // Update speech language when language changes
      if (utteranceRef.current) {
        utteranceRef.current.lang = getSpeechLanguageCode(selectedLanguage);
      }
    }
  }, [selectedLanguage, documentData]);

  const docTypes = [
    { id: 'rental', nameKey: 'rental' },
    { id: 'bank-loan', nameKey: 'bankLoan' },
    { id: 'employment', nameKey: 'employment' },
    { id: 'admission', nameKey: 'admission' },
    { id: 'funding', nameKey: 'funding' },
    { id: 'insurance', nameKey: 'insurance' },
    { id: 'terms', nameKey: 'terms' },
    { id: 'other', nameKey: 'other' }
  ];

  // Function to download the complete report
  const downloadReport = async () => {
    if (!documentData) return;

    try {
      // Create a comprehensive report object with all data
      const reportData = {
        documentInfo: {
          id: documentData._id,
          filename: documentData.filename,
          docType: documentData.docType,
          uploadedAt: documentData.uploadedAt,
          status: documentData.status,
          language: selectedLanguage
        },
        summary: {
          text: summary,
          language: selectedLanguage,
          audioUrl: audioUrl
        },
        forensicReport: documentData.forensicReport,
        pictogram: {
          url: documentData.pictogram?.imageUrl
            ? (documentData.pictogram.imageUrl.startsWith('http')
              ? documentData.pictogram.imageUrl
              : `${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000'}${documentData.pictogram.imageUrl}`)
            : documentData.pictogramSvgUrl,
          description: documentData.pictogram?.description,
          data: documentData.pictogram
        }
      };

      // Create a Blob with the report data as JSON
      const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      // Create a download link for the JSON report
      const a = document.createElement('a');
      a.href = url;
      a.download = `document-analysis-report-${documentData._id}.json`;
      document.body.appendChild(a);
      a.click();

      // Clean up
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Also create a human-readable text report
      const textReport = `
SUPERLEGALDOC AI - DOCUMENT ANALYSIS REPORT
==========================================

Document Information:
- ID: ${documentData._id}
- Filename: ${documentData.filename}
- Type: ${documentData.docType}
- Language: ${selectedLanguage}
- Uploaded: ${new Date(documentData.uploadedAt).toLocaleString()}
- Status: ${documentData.status}

Document Summary:
${summary}

Forensic Analysis Report:
- Authenticity Score: ${documentData.forensicReport?.score !== undefined && documentData.forensicReport?.score !== null
          ? `${Math.round(documentData.forensicReport.score)}%`
          : documentData.forensicReport?.authentication?.score !== undefined
            ? `${Math.round(documentData.forensicReport.authentication.score)}%`
            : '0%'}
- Verdict: ${documentData.forensicReport?.verdict || 'N/A'}
- Confidence: ${documentData.forensicReport?.confidence || 'N/A'}%
- Assessment: ${documentData.forensicReport?.assessment?.verdict || 'N/A'}

Generated Image:
- Image URL: ${documentData.pictogram?.imageUrl
          ? (documentData.pictogram.imageUrl.startsWith('http')
            ? documentData.pictogram.imageUrl
            : `${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000'}${documentData.pictogram.imageUrl}`)
          : documentData.pictogramSvgUrl || 'N/A'}
- Description: ${documentData.pictogram?.description || 'N/A'}

Audio Summary:
- Audio file available at: ${audioUrl || 'N/A'}

Generated on: ${new Date().toLocaleString()}
      `.trim();

      // Create a text version of the report
      const textBlob = new Blob([textReport], { type: 'text/plain' });
      const textUrl = URL.createObjectURL(textBlob);

      // Create a download link for the text report
      const textLink = document.createElement('a');
      textLink.href = textUrl;
      textLink.download = `document-analysis-report-${documentData._id}.txt`;
      document.body.appendChild(textLink);
      textLink.click();

      // Clean up
      document.body.removeChild(textLink);
      URL.revokeObjectURL(textUrl);
    } catch (error) {
      console.error('Error downloading report:', error);
      setError('Failed to download report');
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated gradient background */}
      <style>{`
        .ai-gradient { background: linear-gradient(135deg,#06b6d4 0%,#7c3aed 50%,#a78bfa 100%); background-size: 300% 300%; animation: gradientShift 12s ease infinite; }
        @keyframes gradientShift { 0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%} }
        .floaty { position:absolute; border-radius:50%; filter:blur(40px); opacity:0.45; animation: floaty 8s ease-in-out infinite; }
        .floaty.slow { animation-duration:14s; }
        @keyframes floaty { 0%{transform:translateY(0) translateX(0) scale(1)}50%{transform:translateY(-30px) translateX(20px) scale(1.05)}100%{transform:translateY(0) translateX(0) scale(1)} }
      `}</style>

      <div className="ai-gradient absolute inset-0 -z-10 opacity-95" />
      <div className="floaty slow" style={{ width: 360, height: 360, background: 'rgba(99,102,241,0.18)', top: -80, left: -80 }} />
      <div className="floaty" style={{ width: 240, height: 240, background: 'rgba(6,182,212,0.14)', bottom: -40, right: -40 }} />
      <div className="floaty" style={{ width: 160, height: 160, background: 'rgba(168,85,247,0.12)', top: 120, right: 40 }} />

      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm shadow-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-white/10 text-white p-2 rounded-lg shadow backdrop-blur-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-white">{t('uploadDocument')}</h1>
            </div>
            <div className="flex items-center space-x-3">
              {/* Language Selector */}
              <select
                value={selectedLanguage}
                onChange={(e) => {
                  setSelectedLanguage(e.target.value);
                  changeLanguage(e.target.value);
                }}
                className="block pl-3 pr-10 py-2 text-base border border-white/20 rounded-md bg-white/10 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
              >
                <option value="english" className="bg-gray-800">English</option>
                <option value="kannada" className="bg-gray-800">ಕನ್ನಡ</option>
                <option value="hindi" className="bg-gray-800">हिंदी</option>
              </select>

              <button
                onClick={() => {
                  stopAudio();
                  navigate('/dashboard');
                }}
                className="px-4 py-2 border border-white/20 text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                <svg className="h-4 w-4 mr-2 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                {t('backToDashboard')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
          <div className="p-6">
            {error && (
              <div className="mb-4 rounded-md bg-red-500/20 p-4 border border-red-300/30 backdrop-blur-sm">
                <div className="flex items-center">
                  <svg className="h-5 w-5 text-red-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div className="ml-3 text-sm text-red-100">
                    {error}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Upload Section */}
              <div>
                <div
                  className="border-2 border-dashed border-white/30 rounded-2xl p-8 text-center cursor-pointer hover:border-white/50 transition-colors bg-white/5 backdrop-blur-sm"
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onClick={() => document.getElementById('file-input').click()}
                >
                  <input
                    id="file-input"
                    type="file"
                    className="hidden"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                  <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-white/10">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <p className="mt-4 text-lg font-medium text-white">
                    <span className="text-white">{t('clickToUpload')}</span> {t('dragAndDrop')}
                  </p>
                  <p className="mt-1 text-sm text-white/70">
                    {t('fileTypes')}
                  </p>

                  {file && (
                    <div className="mt-4 p-3 bg-white/10 rounded-lg border border-white/20 backdrop-blur-sm">
                      <p className="text-sm font-medium text-white truncate">{file.name}</p>
                      <p className="text-xs text-white/70">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                  )}
                </div>

                {/* Document Type Selector */}
                <div className="mt-6">
                  <label htmlFor="doc-type" className="block text-sm font-medium text-white mb-2">
                    {t('documentType')}
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <svg className="h-5 w-5 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <select
                      id="doc-type"
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                      className="pl-10 block w-full pl-3 pr-10 py-2 text-base border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm rounded-md bg-white/10 text-white backdrop-blur-sm"
                    >
                      {docTypes.map(type => (
                        <option key={type.id} value={type.id} className="text-gray-900">{t(type.nameKey)}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Upload Button */}
                <div className="mt-6">
                  <button
                    onClick={handleUpload}
                    disabled={!file || isUploading}
                    className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-lg text-sm font-medium text-white transition duration-200 ${!file || isUploading
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 hover:shadow-xl'
                      }`}
                  >
                    {isUploading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {t('uploading')}
                      </>
                    ) : (
                      <>
                        <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        {t('uploadDocument')}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Summary and Pictogram Section */}
              <div>
                <h2 className="text-lg font-medium text-white mb-4 drop-shadow-lg">Document Analysis</h2>

                {/* Upload Progress */}
                {isUploading && (
                  <div className="mb-6 bg-white/10 rounded-lg p-4 border border-white/20 backdrop-blur-sm">
                    <div className="flex justify-between text-sm text-white/80 mb-2">
                      <span>Processing document...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full bg-white/20 rounded-full h-2.5">
                      <div
                        className="bg-indigo-500 h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Forensic Check Status */}
                <div className="bg-white/10 rounded-lg p-4 mb-6 border border-white/20 backdrop-blur-sm">
                  <div className="flex items-center">
                    <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${forensicStatus === 'complete' ? 'bg-green-500/20' :
                      forensicStatus === 'processing' ? 'bg-yellow-500/20' :
                        forensicStatus === 'error' ? 'bg-red-500/20' : 'bg-gray-500/20'
                      }`}>
                      {forensicStatus === 'complete' ? (
                        <svg className="h-5 w-5 text-green-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : forensicStatus === 'processing' ? (
                        <svg className="h-5 w-5 text-yellow-300 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : forensicStatus === 'error' ? (
                        <svg className="h-5 w-5 text-red-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      ) : (
                        <svg className="h-5 w-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      )}
                    </div>
                    <div className="ml-4">
                      <h3 className="text-sm font-medium text-white">
                        {forensicStatus === 'complete' ? 'Analysis Complete' :
                          forensicStatus === 'processing' ? 'Analyzing Document...' :
                            forensicStatus === 'error' ? 'Analysis Failed' : 'Pending Analysis'}
                      </h3>
                      <p className="text-sm text-white/70">
                        {forensicStatus === 'complete' ? 'Document processing and forensic analysis complete' :
                          forensicStatus === 'processing' ? 'Processing document and running forensic checks...' :
                            forensicStatus === 'error' ? 'Failed to process document' : 'Document analysis will begin after upload'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Document Summary with Murf AI Voice */}
                {documentData && (forensicStatus === 'processing' || forensicStatus === 'complete') && (
                  <div className="mb-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3">
                      <h3 className="text-sm font-medium text-white">Document Summary ({selectedLanguage.charAt(0).toUpperCase() + selectedLanguage.slice(1)})</h3>
                      {summary && (
                        <button
                          onClick={toggleAudio}
                          disabled={!summary}
                          className={`inline-flex items-center px-3 py-1.5 border border-white/20 shadow-sm text-xs font-medium rounded-md text-white bg-white/10 hover:bg-white/20 backdrop-blur-sm transition duration-200 ${!summary ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                        >
                          {isPlaying ? (
                            <>
                              <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Stop
                            </>
                          ) : (
                            <>
                              <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Play Summary
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <div className="bg-white/10 rounded-lg p-4 border border-white/20 backdrop-blur-sm">
                      {summary ? (
                        <div className="prose prose-sm max-w-none">
                          <p className={`text-white whitespace-pre-wrap ${selectedLanguage === 'kannada' ? 'kannada-text' : ''}`}>
                            {summary}
                          </p>
                        </div>
                      ) : forensicStatus === 'complete' ? (
                        <div className="text-center py-6">
                          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-white/10">
                            <svg className="h-6 w-6 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <p className="mt-3 text-sm text-white/70">Summary not available for this document</p>
                        </div>
                      ) : (
                        <div className="flex items-center text-white/70">
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white/50" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span>Generating document summary...</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Generated Image Visualization */}
                {documentData && (forensicStatus === 'processing' || forensicStatus === 'complete' || forensicStatus === 'error') && (
                  <div className="mb-6">
                    <h3 className="text-sm font-medium text-white mb-2">Generated Image</h3>
                    <div className="bg-white/5 rounded-lg p-4 border border-white/10 backdrop-blur-sm">
                      <div className="flex items-center justify-center min-h-[300px]">
                        {documentData.pictogram?.imageUrl ? (
                          <div className="text-center w-full">
                            <img
                              src={
                                documentData.pictogram.imageUrl.startsWith('http')
                                  ? documentData.pictogram.imageUrl
                                  : documentData.pictogram.imageUrl.startsWith('/pictograms')
                                    ? `${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000'}${documentData.pictogram.imageUrl}`
                                    : `${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000'}${documentData.pictogram.imageUrl.startsWith('/') ? '' : '/'}${documentData.pictogram.imageUrl}`
                              }
                              alt="Visual representation of document summary generated by Gemini AI"
                              className="max-h-[400px] mx-auto rounded-lg shadow-md w-full object-contain bg-white p-2"
                              onError={(e) => {
                                console.error('Failed to load Gemini-generated image:', e);
                                console.error('Image URL attempted:', e.target.src);
                                console.error('Document pictogram data:', documentData.pictogram);
                                e.target.style.display = 'none';
                                const errorDiv = document.createElement('div');
                                errorDiv.className = 'text-center text-white/70 p-4';
                                errorDiv.innerHTML = '<p class="text-sm">Image not available - Gemini image generation may have failed</p>';
                                e.target.parentElement.appendChild(errorDiv);
                              }}
                              onLoad={() => {
                                console.log('✅ Gemini-generated image loaded successfully:', documentData.pictogram.imageUrl);
                              }}
                            />
                            {documentData.pictogram?.description && (
                              <p className="mt-3 text-sm text-white font-medium">{documentData.pictogram.description}</p>
                            )}
                            <p className="mt-1 text-xs text-white/70">Animated visual representation of document summary generated by Gemini AI</p>
                          </div>
                        ) : forensicStatus === 'complete' || forensicStatus === 'error' ? (
                          <div className="text-center py-8">
                            <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <p className="mt-2 text-sm text-white/70">Generated image not available for this document</p>
                            <p className="mt-1 text-xs text-white/60">The image generation may have failed. Please check server logs.</p>
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <svg className="animate-spin h-8 w-8 text-white/60 mx-auto" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            <p className="mt-2 text-sm text-white/70">Generating animated image from document summary...</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Forensic Report */}
                {documentData && (forensicStatus === 'complete' || forensicStatus === 'error') && documentData.forensicReport && (
                  <div className="mb-6">
                    <h3 className="text-sm font-medium text-white mb-2">Forensic Report</h3>
                    <div className="bg-white/5 rounded-lg p-4 border border-white/10 backdrop-blur-sm">
                      {/* Only Percentage */}
                      <div className="text-center">
                        <div className="mb-2">
                          <span className="text-5xl font-bold text-white">
                            {documentData.forensicReport.score !== undefined && documentData.forensicReport.score !== null
                              ? `${Math.round(documentData.forensicReport.score)}%`
                              : documentData.forensicReport.authentication?.score !== undefined
                                ? `${Math.round(documentData.forensicReport.authentication.score)}%`
                                : '0%'}
                          </span>
                        </div>
                        <p className="text-xs text-white/70 mt-2">Document Authenticity Score</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                {forensicStatus === 'complete' && documentData && (
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                      className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
                      onClick={downloadDocumentAsPDF}
                    >
                      Download PDF
                    </button>
                    <button
                      className="inline-flex items-center justify-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
                      onClick={() => console.log('Share with Advocate')}
                    >
                      Share with Advocate
                    </button>
                    <button
                      className="inline-flex items-center justify-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
                      onClick={() => console.log('Re-run Analysis')}
                    >
                      Re-run Analysis
                    </button>
                    <button
                      className="inline-flex items-center justify-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
                      onClick={downloadReport}
                    >
                      Download Report
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UploadPage;