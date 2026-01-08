import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserDocuments, deleteDocument } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import { translateText } from '../utils/translator';

const HistoryPage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();
  const [documents, setDocuments] = useState([]);
  const [translatedSummaries, setTranslatedSummaries] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch document history from API
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await getUserDocuments();

        // Handle both response formats
        if (response.data.success) {
          setDocuments(response.data.documents || []);
        } else if (Array.isArray(response.data)) {
          // Old format - array of documents
          setDocuments(response.data || []);
        } else {
          setError(t('failedToLoadDocumentHistory'));
        }
      } catch (err) {
        console.error('Error fetching document history:', err);
        setError(err.response?.data?.msg || t('failedToLoadDocumentHistory'));
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  // Auto-translate document summaries when language changes
  useEffect(() => {
    const translateSummaries = async () => {
      if (language === 'english' || !documents || documents.length === 0) {
        setTranslatedSummaries({});
        return;
      }

      const translations = {};
      for (const doc of documents) {
        if (doc && doc.summary) {
          let summaryText = '';
          // Handle the current summary structure
          if (doc.summary.overview) {
            summaryText = doc.summary.overview;
          } else if (doc.summary.fullText) {
            summaryText = doc.summary.fullText;
          } else if (doc.summary.tl_dr) {
            // Fallback for older documents
            summaryText = doc.summary.tl_dr;
          }

          if (summaryText) {
            try {
              translations[doc._id] = await translateText(summaryText, language);
            } catch (err) {
              console.error('Translation error for document:', doc._id, err);
              translations[doc._id] = summaryText;
            }
          }
        }
      }
      setTranslatedSummaries(translations);
    };

    translateSummaries();
  }, [language, documents]);

  const handlePlayExplanation = async (docId) => {
    try {
      // In a real app, this would trigger TTS for the document summary
      const doc = documents.find(d => d._id === docId);
      if (doc && doc.summary) {
        let summaryText = '';
        // Handle the current summary structure
        if (doc.summary.overview) {
          summaryText = doc.summary.overview;
        } else if (doc.summary.fullText) {
          summaryText = doc.summary.fullText;
        } else if (doc.summary.tl_dr) {
          // Fallback for older documents
          summaryText = doc.summary.tl_dr;
        }

        // Try to use the Web Speech API for text-to-speech
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(summaryText);

          // Set language based on current selection
          if (language === 'kannada') {
            utterance.lang = 'kn-IN';
          } else if (language === 'hindi') {
            utterance.lang = 'hi-IN';
          } else {
            utterance.lang = 'en-US';
          }

          utterance.rate = 1.0;
          utterance.pitch = 1.0;
          utterance.volume = 1.0;

          window.speechSynthesis.speak(utterance);
          console.log('Playing voice explanation for document:', docId);
        } else {
          alert(t('textToSpeechNotSupported'));
        }
      } else {
        alert(t('noSummaryAvailable'));
      }
    } catch (err) {
      console.error('Error playing explanation:', err);
      alert(t('failedToPlayVoiceExplanation'));
    }
  };

  const handleOpenDetail = (docId) => {
    navigate(`/document/${docId}`);
  };

  const handleShareAgain = (docId) => {
    // Navigate to the connect advocate page with the document ID
    navigate(`/advocates?documentId=${docId}`);
  };

  const handleDelete = async (docId) => {
    if (window.confirm(t('confirmDeleteDocument'))) {
      try {
        // Call the API to delete the document
        const response = await deleteDocument(docId);

        if (response.data && response.data.success) {
          // Update the UI by removing the document from the list
          setDocuments(docs => docs.filter(doc => doc._id !== docId));

          // Also remove any translated summary for this document
          setTranslatedSummaries(prev => {
            const updated = { ...prev };
            delete updated[docId];
            return updated;
          });

          console.log('Document deleted successfully:', docId);
        } else {
          throw new Error(response.data?.msg || t('failedToDeleteDocument'));
        }
      } catch (err) {
        console.error('Error deleting document:', err);
        alert(t('failedToDeleteDocument'));
      }
    }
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

        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
            <p className="mt-4 text-white/80">{t('loading')}...</p>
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

        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="text-red-400 font-medium">{error}</div>
            <button
              onClick={() => navigate('/dashboard')}
              className="mt-4 px-4 py-2 border border-white/20 text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
            >
              {t('backToDashboard')}
            </button>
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

      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm shadow-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="bg-white/10 text-white p-2 rounded-lg shadow backdrop-blur-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-white">{t('documentHistory')}</h1>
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
                className="px-4 py-2 border border-white/20 text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                {t('backToDashboard')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
          {/* Document List */}
          <div className="divide-y divide-white/10">
            {(!documents || documents.length === 0) ? (
              <div className="px-6 py-12 text-center">
                <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-white">{t('noDocuments')}</h3>
                <p className="mt-1 text-sm text-white/80">{t('noDocumentsDesc')}</p>
                <div className="mt-6">
                  <button
                    onClick={() => navigate('/upload')}
                    className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
                  >
                    {t('uploadDocument')}
                  </button>
                </div>
              </div>
            ) : (
              documents.map((doc) => (
                <div key={doc._id} className="px-6 py-4 hover:bg-white/5 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-12 w-12 rounded-md bg-indigo-500/20 flex items-center justify-center text-lg">
                        {doc.docType === 'rental' && '🏢'}
                        {doc.docType === 'employment' && '💼'}
                        {doc.docType === 'bank-loan' && '💰'}
                        {doc.docType === 'insurance' && '🛡️'}
                        {doc.docType === 'admission' && '🎓'}
                        {doc.docType === 'funding' && '💸'}
                        {doc.docType === 'terms' && '📜'}
                        {doc.docType === 'other' && '📄'}
                        {!doc.docType && '📄'}
                      </div>
                      <div className="ml-4">
                        <div className="flex items-center">
                          <h3 className="text-sm font-medium text-white">{doc.filename || t('untitledDocument')}</h3>
                          {doc.forensicReport && (
                            <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${doc.forensicReport.score >= 80 ? 'bg-green-500/30 text-green-200 border border-green-400/30' :
                              doc.forensicReport.score >= 60 ? 'bg-yellow-500/30 text-yellow-200 border border-yellow-400/30' :
                                'bg-red-500/30 text-red-200 border border-red-400/30'
                              }`}>
                              {doc.forensicReport.score}%
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-white/80 mt-1">
                          {translatedSummaries[doc._id] || (doc.summary && (doc.summary.overview || doc.summary.fullText || doc.summary.tl_dr)) || t('summaryNotAvailable')}
                        </p>
                        <div className="flex items-center mt-1">
                          <span className="inline-flex items-center text-xs text-white/60">
                            <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                            </svg>
                            {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : t('unknownDate')}
                          </span>
                          <span className="ml-3 inline-flex items-center text-xs text-white/60">
                            <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                            </svg>
                            {doc.languageDetected || t('unknown')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handlePlayExplanation(doc._id)}
                        className="inline-flex items-center p-2 border border-white/20 rounded-md text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                        title={t('playExplanation')}
                      >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleOpenDetail(doc._id)}
                        className="inline-flex items-center p-2 border border-white/20 rounded-md text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                        title={t('openDetail')}
                      >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleShareAgain(doc._id)}
                        className="inline-flex items-center p-2 border border-white/20 rounded-md text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                        title={t('shareAgain')}
                      >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDelete(doc._id)}
                        className="inline-flex items-center p-2 border border-white/20 rounded-md text-white/60 hover:text-red-400 hover:bg-white/10 transition-colors"
                        title={t('deleteDocument')}
                      >
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryPage;