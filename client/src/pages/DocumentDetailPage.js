import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getDocumentById, getDocumentFile, getDocumentFileUrl, runForensicAnalysis, deleteDocument } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const DocumentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [documentFileUrl, setDocumentFileUrl] = useState(null);
  const audioRef = useRef(null);
  const utteranceRef = useRef(null);

  useEffect(() => {
    fetchDocument();
  }, [id]);

  // Clean up audio and blob URLs on component unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      // Clean up Web Speech API
      if (utteranceRef.current && window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
      }
      // Clean up blob URL
      if (documentFileUrl) {
        URL.revokeObjectURL(documentFileUrl);
      }
    };
  }, [documentFileUrl]);

  const fetchDocument = async () => {
    try {
      setLoading(true);
      const response = await getDocumentById(id);

      // Handle different response formats
      let docData;
      if (response.data && response.data.success) {
        // New format with success flag
        docData = response.data.document || response.data.data || response.data;
      } else if (response.data && response.data._id) {
        // Direct document object
        docData = response.data;
      } else {
        // Handle unexpected response format
        console.warn('Unexpected document response format:', response.data);
        docData = response.data;
      }

      setDocument(docData);
      
      // Create blob URL for document file preview (for PDFs and images)
      if (docData && (docData.contentType === 'application/pdf' || docData.contentType?.startsWith('image/'))) {
        try {
          const fileResponse = await getDocumentFile(id);
          const blob = new Blob([fileResponse.data], { 
            type: docData.contentType || 'application/octet-stream' 
          });
          const blobUrl = URL.createObjectURL(blob);
          setDocumentFileUrl(blobUrl);
        } catch (fileError) {
          console.error('Error loading document file for preview:', fileError);
          // Fallback to URL with token for iframe
          setDocumentFileUrl(getDocumentFileUrl(id));
        }
      }
    } catch (err) {
      console.error('Error fetching document:', err);
      setError(t('failedToLoadDocument'));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(t('confirmDeleteDocument'))) {
      try {
        setIsDeleting(true);
        // Use the DELETE method from the API utils
        const response = await deleteDocument(id);

        if (response.data && response.data.success) {
          navigate('/dashboard');
        } else {
          throw new Error(response.data?.msg || t('failedToDeleteDocument'));
        }
      } catch (err) {
        console.error('Error deleting document:', err);
        setError(t('failedToDeleteDocument'));
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleReRunAI = async () => {
    // AI analysis is not implemented in the current API
    alert(t('aiAnalysisFunctionality'));
  };

  const handleRunForensic = async () => {
    try {
      setIsAnalyzing(true);
      await runForensicAnalysis(id);
      // Refresh document data
      fetchDocument();
    } catch (err) {
      console.error('Error running forensic analysis:', err);
      setError(t('failedToRunForensicAnalysis'));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDownload = async () => {
    try {
      console.log('Starting document download for ID:', id);
      
      // Use the authenticated API call to get the file as a blob
      const response = await getDocumentFile(id);
      
      console.log('Download response received:', {
        status: response.status,
        statusText: response.statusText,
        contentType: response.headers['content-type'],
        dataType: typeof response.data,
        isBlob: response.data instanceof Blob,
        blobSize: response.data instanceof Blob ? response.data.size : 'N/A'
      });
      
      // Check if response is successful
      if (response.status < 200 || response.status >= 300) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      // Check content type - if it's JSON, it's an error
      const contentType = response.headers['content-type'] || '';
      if (contentType.includes('application/json')) {
        // This is an error response, try to parse it
        let errorData;
        if (response.data instanceof Blob) {
          const text = await response.data.text();
          errorData = JSON.parse(text);
        } else {
          errorData = response.data;
        }
        throw new Error(errorData.msg || errorData.error || 'File download failed');
      }
      
      // Verify we have valid data
      if (!response.data) {
        throw new Error('No file data received');
      }
      
      // Create a Blob from the response data
      const docContentType = document?.contentType || contentType || 'application/octet-stream';
      const blob = response.data instanceof Blob 
        ? response.data 
        : new Blob([response.data], { 
            type: docContentType
          });
      
      // Verify blob is not empty
      if (blob.size === 0) {
        throw new Error('Received empty file');
      }
      
      console.log('Creating download link for blob size:', blob.size);
      
      // Create download link - use window.document to avoid shadowing issues
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.setAttribute('download', document?.filename || `document-${id}`);
      link.style.display = 'none';
      
      // Trigger download
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
      
      // Clean up the blob URL
      setTimeout(() => URL.revokeObjectURL(url), 100);
      
      console.log('Download completed successfully');
    } catch (err) {
      console.error('Error downloading document:', err);
      console.error('Error details:', {
        message: err.message,
        response: err.response?.data,
        status: err.response?.status,
        statusText: err.response?.statusText,
        stack: err.stack
      });
      
      // Try fallback method: direct URL download
      try {
        console.log('Attempting fallback download method with direct URL...');
        const downloadUrl = getDocumentFileUrl(id);
        console.log('Fallback URL:', downloadUrl);
        
        // Use window.document to avoid shadowing issues
        const link = window.document.createElement('a');
        link.href = downloadUrl;
        link.setAttribute('download', document?.filename || `document-${id}`);
        link.setAttribute('target', '_blank');
        link.style.display = 'none';
        window.document.body.appendChild(link);
        link.click();
        window.document.body.removeChild(link);
        console.log('Fallback download initiated');
      } catch (fallbackError) {
        console.error('Fallback download also failed:', fallbackError);
        const errorMsg = err.response?.data?.msg || err.message || t('failedToDownloadDocument');
        // Use window.alert to be safe
        window.alert(`${t('failedToDownloadDocument')}\n\nError: ${errorMsg}\n\nPlease check the browser console for more details.`);
      }
    }
  };

  const handleShare = () => {
    // Navigate to the connect advocate page with the current document ID
    navigate(`/advocates?documentId=${id}`);
  };

  const handleCreateCase = () => {
    // Navigate to the connect advocate page with the current document ID
    navigate(`/advocates?documentId=${id}`);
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
    // Get summary text based on selected language
    let summaryText = '';
    if (document.summary) {
      // Check if translatedText exists (could be Map or object)
      if (document.summary.translatedText) {
        if (document.summary.translatedText instanceof Map) {
          // Handle Map structure
          summaryText = document.summary.translatedText.get(language) || 
                       document.summary.translatedText.get('english') || 
                       document.summary.overview || 
                       document.summary.fullText || 
                       '';
        } else if (typeof document.summary.translatedText === 'object') {
          // Handle object structure
          summaryText = document.summary.translatedText[language] || 
                       document.summary.translatedText.english || 
                       document.summary.overview || 
                       document.summary.fullText || 
                       '';
        }
      } else {
        // Fallback to overview, fullText, or tl_dr
        summaryText = document.summary.overview || 
                     document.summary.fullText || 
                     document.summary.tl_dr || 
                     '';
      }
    } else if (document.aiAnalysis?.summary) {
      summaryText = document.aiAnalysis.summary;
    }

    if (!summaryText) return;

    if (isPlaying) {
      stopAudio();
    } else {
      // Stop any ongoing audio
      stopAudio();

      // If we have a Murf AI audio URL, use HTML5 audio
      if (document.audio?.url) {
        const fullAudioUrl = document.audio.url.startsWith('http')
          ? document.audio.url
          : `${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000'}${document.audio.url}`;

        audioRef.current = new Audio(fullAudioUrl);
        audioRef.current.onplay = () => setIsPlaying(true);
        audioRef.current.onended = () => setIsPlaying(false);
        audioRef.current.onerror = () => {
          console.error('Audio playback error, falling back to Web Speech API');
          setIsPlaying(false);
          // Fallback to Web Speech API on error
          speakSummaryWithWebSpeech(summaryText);
        };

        // Play audio
        audioRef.current.play().catch(error => {
          console.error('Audio play error:', error);
          setIsPlaying(false);
          // Fallback to Web Speech API on error
          speakSummaryWithWebSpeech(summaryText);
        });
      } else {
        // Fallback to Web Speech API
        speakSummaryWithWebSpeech(summaryText);
      }
    }
  };

  // Function to speak summary using Web Speech API
  const speakSummaryWithWebSpeech = (text) => {
    if (!text) return;

    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      // Create new utterance
      utteranceRef.current = new SpeechSynthesisUtterance(text);
      utteranceRef.current.lang = getSpeechLanguageCode(language);
      utteranceRef.current.rate = 1.0;
      utteranceRef.current.pitch = 1.0;
      utteranceRef.current.volume = 1.0;

      utteranceRef.current.onstart = () => setIsPlaying(true);
      utteranceRef.current.onend = () => setIsPlaying(false);
      utteranceRef.current.onerror = () => setIsPlaying(false);

      window.speechSynthesis.speak(utteranceRef.current);
    } else {
      console.warn('Web Speech API not supported in this browser');
      alert(t('textToSpeechNotSupported'));
    }
  };

  // Helper function to construct image URL
  const getImageUrl = () => {
    // Check for SVG URL first
    if (document.pictogramSvgUrl) return document.pictogramSvgUrl;

    // Check for PNG image URL
    const imageUrl = document.pictogram?.imageUrl || document.imageUrl;
    if (!imageUrl) return '';

    // If it's already a full URL, use it as is
    if (imageUrl.startsWith('http')) return imageUrl;

    // Otherwise, construct the full URL
    const baseUrl = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';
    return `${baseUrl}${imageUrl}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        {/* animated gradient background + blobs */}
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

        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 p-8">
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
            </div>
            <p className="mt-4 text-center text-white/80">{t('loadingDocument')}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        {/* animated gradient background + blobs */}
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

        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 p-8">
            <div className="rounded-lg bg-red-500/20 p-4 border border-red-400/30">
              <div className="text-sm text-white">
                {error}
              </div>
            </div>
            <div className="mt-6">
              <button
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                ← {t('backToDashboard')}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!document || typeof document !== 'object') {
    return (
      <div className="min-h-screen relative overflow-hidden">
        {/* animated gradient background + blobs */}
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

        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 p-8">
            <div className="text-center">
              <h3 className="text-lg font-medium text-white">{t('documentNotFound')}</h3>
              <p className="mt-1 text-sm text-white/80">{t('documentCouldNotBeFound')}</p>
              <div className="mt-6">
                <button
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex items-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
                >
                  ← {t('backToDashboard')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* animated gradient background + blobs */}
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

      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-white">{document.filename || t('document')}</h1>
                <p className="mt-1 text-sm text-white/80">
                  {t('uploadedOn')} {document.uploadDate ? new Date(document.uploadDate).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              <div className="flex items-center space-x-3">
                {/* Language Selector */}
                <select
                  value={language}
                  onChange={(e) => changeLanguage(e.target.value)}
                  className="block pl-3 pr-10 py-2 text-base border border-white/20 rounded-md bg-white/10 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
                >
                  <option value="english" className="bg-gray-800">English</option>
                  <option value="kannada" className="bg-gray-800">ಕನ್ನಡ</option>
                  <option value="hindi" className="bg-gray-800">हिंदी</option>
                </select>

                <button
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex items-center px-3 py-2 border border-white/20 shadow-sm text-sm leading-4 font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
                >
                  ← {t('back')}
                </button>
              </div>
            </div>
          </div>

          <div className="px-6 py-4">
            {error && (
              <div className="mb-4 rounded-lg bg-red-500/20 p-4 border border-red-400/30">
                <div className="text-sm text-white">
                  {error}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Document Preview */}
              <div>
                <h2 className="text-lg font-medium text-white mb-4">{t('documentPreview')}</h2>
                <div className="bg-white/10 rounded-lg p-4 h-96 flex items-center justify-center border border-white/10 overflow-hidden">
                  {document?.contentType && document.contentType.startsWith('image/') ? (
                    <img
                      src={documentFileUrl || getDocumentFileUrl(document._id)}
                      alt={t('documentPreview')}
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => {
                        console.error('Failed to load image:', e);
                        e.target.onerror = null;
                        e.target.style.display = 'none';
                        const errorDiv = document.createElement('div');
                        errorDiv.className = 'text-center';
                        errorDiv.innerHTML = `
                          <svg class="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <p class="mt-2 text-sm text-white/80">${t('failedToLoadImage')}</p>
                          <button class="mt-2 inline-flex items-center px-3 py-1 border border-white/20 text-xs font-medium rounded text-white bg-white/10 hover:bg-white/20 transition-colors" onclick="window.location.reload()">
                            ${t('retry')}
                          </button>
                        `;
                        e.target.parentElement.appendChild(errorDiv);
                      }}
                    />
                  ) : document?.contentType === 'application/pdf' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center">
                      {documentFileUrl ? (
                        <iframe
                          src={`${documentFileUrl}#toolbar=1`}
                          className="w-full h-full border-0"
                          title={t('documentPreview')}
                          style={{ minHeight: '500px' }}
                          onError={(e) => {
                            console.error('Failed to load PDF in iframe:', e);
                            setError(t('failedToLoadDocument'));
                          }}
                        />
                      ) : (
                        <div className="text-center">
                          <svg className="mx-auto h-12 w-12 text-white/60 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                          <p className="mt-2 text-sm text-white/80">{t('loadingDocument')}</p>
                        </div>
                      )}
                      <div className="mt-2">
                        <button 
                          onClick={handleDownload}
                          className="inline-flex items-center px-3 py-1 border border-white/20 text-xs font-medium rounded text-white bg-white/10 hover:bg-white/20 transition-colors"
                        >
                          <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          {t('downloadPdf')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="mt-2 text-sm text-white/80">{t('document')}</p>
                      <button 
                        onClick={handleDownload}
                        className="mt-2 inline-flex items-center px-3 py-1 border border-white/20 text-xs font-medium rounded text-white bg-white/10 hover:bg-white/20 transition-colors"
                      >
                        {t('downloadFile')}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Document Information */}
              <div>
                <h2 className="text-lg font-medium text-white mb-4">{t('documentInformation')}</h2>
                <div className="bg-white/10 rounded-lg p-4 border border-white/10">
                  <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                    <div className="sm:col-span-1">
                      <dt className="text-sm font-medium text-white/80">{t('fileName')}</dt>
                      <dd className="mt-1 text-sm text-white">{document.filename || 'N/A'}</dd>
                    </div>
                    <div className="sm:col-span-1">
                      <dt className="text-sm font-medium text-white/80">{t('fileSize')}</dt>
                      <dd className="mt-1 text-sm text-white">{document.size ? (document.size / 1024 / 1024).toFixed(2) : 'N/A'} MB</dd>
                    </div>
                    <div className="sm:col-span-1">
                      <dt className="text-sm font-medium text-white/80">{t('documentType')}</dt>
                      <dd className="mt-1 text-sm text-white capitalize">{document.docType || 'N/A'}</dd>
                    </div>
                    <div className="sm:col-span-1">
                      <dt className="text-sm font-medium text-white/80">{t('status')}</dt>
                      <dd className="mt-1 text-sm text-white">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${document.status === 'uploaded' ? 'bg-blue-500/30 text-blue-200 border border-blue-400/30' :
                          document.status === 'processing' ? 'bg-yellow-500/30 text-yellow-200 border border-yellow-400/30' :
                            document.status === 'processed' ? 'bg-green-500/30 text-green-200 border border-green-400/30' :
                              document.status === 'error' ? 'bg-red-500/30 text-red-200 border border-red-400/30' :
                                'bg-gray-500/30 text-gray-200 border border-gray-400/30'
                          }`}>
                          {document.status || 'N/A'}
                        </span>
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-sm font-medium text-white/80">{t('uploadDate')}</dt>
                      <dd className="mt-1 text-sm text-white">
                        {document.uploadDate ? new Date(document.uploadDate).toLocaleString() : 'N/A'}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* AI Analysis */}
                {document.aiAnalysis && (
                  <div className="mt-6">
                    <h2 className="text-lg font-medium text-white mb-4">{t('aiAnalysis')}</h2>
                    <div className="bg-white/10 rounded-lg p-4 border border-white/10">
                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-md font-medium text-white">{t('confidenceScore')}</h3>
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${(document.aiAnalysis?.confidence || 0) >= 80 ? 'bg-green-500/30 text-green-200 border border-green-400/30' :
                            (document.aiAnalysis?.confidence || 0) >= 60 ? 'bg-yellow-500/30 text-yellow-200 border border-yellow-400/30' :
                              'bg-red-500/30 text-red-200 border border-red-400/30'
                            }`}>
                            {(document.aiAnalysis?.confidence || 0)}%
                          </span>
                        </div>
                        <div className="w-full bg-white/10 rounded-full h-2.5">
                          <div
                            className={`h-2.5 rounded-full ${(document.aiAnalysis?.confidence || 0) >= 80 ? 'bg-green-500' :
                              (document.aiAnalysis?.confidence || 0) >= 60 ? 'bg-yellow-500' :
                                'bg-red-500'
                              }`}
                            style={{ width: `${(document.aiAnalysis?.confidence || 0)}%` }}
                          ></div>
                        </div>
                      </div>

                      <div className="mb-4">
                        <h3 className="text-md font-medium text-white mb-2">{t('keyPoints')}</h3>
                        <ul className="list-disc pl-5 space-y-1">
                          {document.aiAnalysis?.keyPoints && document.aiAnalysis.keyPoints.map((point, index) => (
                            <li key={index} className="text-white/90">{point}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-md font-medium text-white">{t('summary')}</h3>
                          <button
                            onClick={toggleAudio}
                            className="flex items-center px-3 py-1 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm transition-colors"
                          >
                            {isPlaying ? (
                              <>
                                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"></path>
                                </svg>
                                {t('stop')}
                              </>
                            ) : (
                              <>
                                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd"></path>
                                </svg>
                                {t('play')}
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-white/90">{document.aiAnalysis.summary || t('summaryNotAvailable')}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Forensic Report */}
                {document.forensicReport && (
                  <div className="mt-6">
                    <h2 className="text-lg font-medium text-white mb-4">{t('forensicReport')}</h2>
                    {document.forensicReport ? (
                      <div className="bg-white/10 rounded-lg p-6 border border-white/10">
                        {/* Forensic Score */}
                        <div className="mb-6">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="text-md font-medium text-white">{t('authenticityScore')}</h3>
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${(document.forensicReport?.score || 0) >= 80 ? 'bg-green-500/30 text-green-200 border border-green-400/30' :
                              (document.forensicReport?.score || 0) >= 60 ? 'bg-yellow-500/30 text-yellow-200 border border-yellow-400/30' :
                                'bg-red-500/30 text-red-200 border border-red-400/30'
                              }`}>
                              {(document.forensicReport?.score || 0)}%
                            </span>
                          </div>
                          <div className="w-full bg-white/10 rounded-full h-2.5">
                            <div
                              className={`h-2.5 rounded-full ${(document.forensicReport?.score || 0) >= 80 ? 'bg-green-500' :
                                (document.forensicReport?.score || 0) >= 60 ? 'bg-yellow-500' :
                                  'bg-red-500'
                                }`}
                              style={{ width: `${(document.forensicReport?.score || 0)}%` }}
                            ></div>
                          </div>
                          {/* Display the assessment message */}
                          {document.forensicReport.assessment?.assessment ? (
                            <p className="mt-2 text-sm text-white/80">
                              {document.forensicReport.assessment.assessment}
                            </p>
                          ) : (
                            <p className="mt-2 text-sm text-white/80">
                              {document.forensicReport.verdict === 'GENUINE'
                                ? t('documentAppearsAuthentic')
                                : document.forensicReport.verdict === 'SUSPICIOUS'
                                  ? t('documentHasSuspiciousElements')
                                  : t('documentAppearsForged')}
                            </p>
                          )}
                        </div>

                        {/* Reasons */}
                        {document.forensicReport.reasons && document.forensicReport.reasons.length > 0 && (
                          <div className="mb-6">
                            <h3 className="text-md font-medium text-white mb-2">{t('analysisReasons')}</h3>
                            <ul className="list-disc pl-5 space-y-1">
                              {document.forensicReport?.reasons && document.forensicReport.reasons.map((reason, index) => (
                                <li key={index} className="text-white/90">{reason}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Evidence */}
                        {document.forensicReport.artifacts && document.forensicReport.artifacts.length > 0 && (
                          <div>
                            <h3 className="text-md font-medium text-white mb-2">{t('evidence')}</h3>
                            <ul className="list-disc pl-5 space-y-1">
                              {document.forensicReport?.artifacts && document.forensicReport.artifacts.map((artifact, index) => (
                                <li key={index} className="text-white/90">{artifact}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-white/10 rounded-lg p-6 text-center border border-white/10">
                        <p className="text-white/80">{t('forensicReportNotAvailable')}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Document Summary */}
                {document.summary && (
                  <div className="mt-6">
                    <h2 className="text-lg font-medium text-white mb-4">{t('documentSummary')}</h2>
                    <div className="bg-white/10 rounded-lg p-6 border border-white/10">
                      {(() => {
                        // Extract summary text based on current language
                        let summaryText = '';
                        
                        // Check if translatedText exists (could be Map or object)
                        if (document.summary.translatedText) {
                          if (document.summary.translatedText instanceof Map) {
                            // Handle Map structure
                            summaryText = document.summary.translatedText.get(language) || 
                                         document.summary.translatedText.get('english') || 
                                         document.summary.overview || 
                                         document.summary.fullText || 
                                         '';
                          } else if (typeof document.summary.translatedText === 'object') {
                            // Handle object structure
                            summaryText = document.summary.translatedText[language] || 
                                         document.summary.translatedText.english || 
                                         document.summary.overview || 
                                         document.summary.fullText || 
                                         '';
                          }
                        } else {
                          // Fallback to overview, fullText, or tl_dr
                          summaryText = document.summary.overview || 
                                       document.summary.fullText || 
                                       document.summary.tl_dr || 
                                       '';
                        }
                        
                        return summaryText ? (
                          <div className="prose prose-sm max-w-none">
                            <div className="flex items-center justify-between mb-3">
                              <h3 className="text-md font-medium text-white">{t('summary')}</h3>
                              <button
                                onClick={toggleAudio}
                                className="flex items-center px-3 py-1 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm transition-colors"
                              >
                                {isPlaying ? (
                                  <>
                                    <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"></path>
                                    </svg>
                                    {t('stop')}
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd"></path>
                                    </svg>
                                    {t('play')}
                                  </>
                                )}
                              </button>
                            </div>
                            <p className="text-white whitespace-pre-wrap kannada-text">
                              {summaryText}
                            </p>
                          </div>
                        ) : (
                          <div className="text-center py-4">
                            <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <p className="mt-2 text-sm text-white/80">{t('summaryNotAvailableForDocument')}</p>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )}

                {/* Pictogram Visualization */}
                {(document.pictogramSvgUrl || (document.pictogram && document.pictogram.imageUrl) || document.imageUrl) && (
                  <div className="mt-6">
                    <h2 className="text-lg font-medium text-white mb-4">{t('documentPictogram')}</h2>
                    <div className="bg-white/10 rounded-lg p-6 border border-white/10">
                      <div className="flex items-center justify-center min-h-[400px]">
                        <div className="text-center">
                          <img
                            src={getImageUrl()}
                            alt={t('documentPictogram')}
                            className="max-h-96 w-auto mx-auto rounded-lg shadow-lg object-contain"
                            style={{ maxWidth: '100%' }}
                            onError={(e) => {
                              // If the image fails to load, show a fallback
                              e.target.onerror = null;
                              e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="%23d1d4f9"/><path d="M9 12l2 2 4-4" stroke="white" strokeWidth="2" fill="none"/></svg>';
                            }}
                          />
                          <p className="mt-2 text-xs text-white/60">{t('visualRepresentation')}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="px-6 py-4 bg-white/5 border-t border-white/10">
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleShare}
                className="inline-flex items-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                {t('shareWithAdvocate')}
              </button>
              <button
                onClick={handleCreateCase}
                className="inline-flex items-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                {t('createCase')}
              </button>
              <button
                onClick={handleReRunAI}
                disabled={isAnalyzing}
                className="inline-flex items-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 disabled:opacity-50 transition-colors"
              >
                {isAnalyzing ? t('analyzing') : t('reRunAI')}
              </button>
              <button
                onClick={handleRunForensic}
                disabled={isAnalyzing}
                className="inline-flex items-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 disabled:opacity-50 transition-colors"
              >
                {isAnalyzing ? t('analyzing') : t('runForensic')}
              </button>
              <button
                onClick={handleDownload}
                className="inline-flex items-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                {t('download')}
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {isDeleting ? t('deleting') : t('delete')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentDetailPage;