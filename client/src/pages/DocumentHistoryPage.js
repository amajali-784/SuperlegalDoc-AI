import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserDocuments, deleteDocument, getDocumentFileUrl } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import useTranslateText from '../hooks/useTranslateText';
import { memo } from 'react';

const DocumentHistoryPage = ({ isAdmin = false, userId = null }) => {
    const TranslatedText = memo(({ text, language }) => {
        const translated = useTranslateText(text, language);
        return <>{translated}</>;
    });
    const navigate = useNavigate();
    const { t, language, changeLanguage } = useLanguage();
    const [documents, setDocuments] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Fetch document history from API
    useEffect(() => {
        const fetchHistory = async () => {
            try {
                setLoading(true);
                setError('');

                // If admin, fetch documents for specific user
                // Otherwise, fetch current user's documents
                const response = await getUserDocuments();

                // Handle both response formats
                if (response.data.success) {
                    setDocuments(response.data.documents || []);
                } else if (Array.isArray(response.data)) {
                    // Old format - array of documents
                    setDocuments(response.data || []);
                } else {
                    setError('Failed to load document history');
                }
            } catch (err) {
                console.error('Error fetching document history:', err);
                setError(err.response?.data?.msg || 'Failed to load document history');
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [isAdmin, userId]);



    const handlePlayExplanation = async (docId) => {
        try {
            // In a real app, this would trigger TTS for the document summary
            const doc = documents.find(d => d._id === docId);
            if (doc && doc.summary && doc.summary.tl_dr) {
                // Try to use the Web Speech API for text-to-speech
                if ('speechSynthesis' in window) {
                    const utterance = new SpeechSynthesisUtterance(doc.summary.tl_dr);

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
                    alert('Text-to-speech is not supported in your browser. Please try a modern browser like Chrome or Edge.');
                }
            } else {
                alert('No summary available for this document.');
            }
        } catch (err) {
            console.error('Error playing explanation:', err);
            alert('Failed to play voice explanation. Please try again.');
        }
    };

    const handleOpenDetail = (docId) => {
        navigate(`/document/${docId}`);
    };

    const handleShareAgain = (docId) => {
        console.log('Sharing document again:', docId);
        alert('Share functionality would be implemented here');
    };

    const handleDelete = async (docId) => {
        if (window.confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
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
                    throw new Error(response.data?.msg || 'Failed to delete document');
                }
            } catch (err) {
                console.error('Error deleting document:', err);
                alert('Failed to delete document. Please try again.');
            }
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">{typeof t('loading') === 'string' ? t('loading') : 'Loading'}...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="text-red-600 font-medium">{error}</div>
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="mt-4 px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                        {typeof t('backToDashboard') === 'string' ? t('backToDashboard') : 'Back to Dashboard'}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                    {/* Header */}
                    <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                        <h1 className="text-2xl font-bold text-gray-900">
                            {isAdmin ? 'User Document History' : (typeof t('documentHistory') === 'string' ? t('documentHistory') : 'Document History')}
                        </h1>
                        <div className="flex items-center space-x-3">
                            {/* Language Selector */}
                            <select
                                value={language}
                                onChange={(e) => changeLanguage(e.target.value)}
                                className="block pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                            >
                                <option value="english">English</option>
                                <option value="kannada">ಕನ್ನಡ</option>
                                <option value="hindi">हिंदी</option>
                            </select>

                            <button
                                onClick={() => navigate(isAdmin ? '/admin' : '/dashboard')}
                                className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                            >
                                {isAdmin ? 'Back to Admin Panel' : (typeof t('backToDashboard') === 'string' ? t('backToDashboard') : 'Back to Dashboard')}
                            </button>
                        </div>
                    </div>

                    {/* Document List */}
                    <div className="divide-y divide-gray-200">
                        {(!documents || documents.length === 0) ? (
                            <div className="px-6 py-12 text-center">
                                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <h3 className="mt-2 text-sm font-medium text-gray-900">{typeof t('noDocuments') === 'string' ? t('noDocuments') : 'No documents'}</h3>
                                <p className="mt-1 text-sm text-gray-500">
                                    {isAdmin ? 'This user has not uploaded any documents yet.' : 'You have not uploaded any documents yet.'}
                                </p>
                            </div>
                        ) : (
                            <ul className="divide-y divide-gray-200">
                                {documents.map((doc) => (
                                    <li key={doc._id}>
                                        <div className="px-6 py-4">
                                            <div className="flex items-center justify-between">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center">
                                                        <svg className="flex-shrink-0 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                        <p className="ml-2 text-sm font-medium text-gray-900 truncate">
                                                            {doc.filename}
                                                        </p>
                                                        <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                            {doc.docType}
                                                        </span>
                                                    </div>
                                                    <div className="mt-2 flex items-center text-sm text-gray-500">
                                                        <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                        Uploaded on {new Date(doc.uploadedAt).toLocaleDateString()}
                                                    </div>
                                                    {doc.forensicReport && doc.forensicReport.score && (
                                                        <div className="mt-2 flex items-center text-sm text-gray-500">
                                                            <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                                            </svg>
                                                            Forensic Score: {doc.forensicReport.score}%
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="ml-4 flex-shrink-0 flex space-x-2">
                                                    <button
                                                        onClick={() => handleOpenDetail(doc._id)}
                                                        className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                                    >
                                                        View
                                                    </button>
                                                    <button
                                                        onClick={() => handleShareAgain(doc._id)}
                                                        className="inline-flex items-center px-3 py-1 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                                    >
                                                        Share
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(doc._id)}
                                                        className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Document Summary */}
                                            {doc.summary && doc.summary.tl_dr && (
                                                <div className="mt-4 bg-gray-50 p-4 rounded-md">
                                                    <h4 className="text-sm font-medium text-gray-900">Summary</h4>
                                                    <p className="mt-1 text-sm text-gray-600">
                                                        <TranslatedText text={doc.summary.tl_dr} language={language} />
                                                    </p>
                                                    <div className="mt-2 flex items-center">
                                                        <button
                                                            onClick={() => handlePlayExplanation(doc._id)}
                                                            className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-500"
                                                        >
                                                            <svg className="flex-shrink-0 mr-1.5 h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                                            </svg>
                                                            Listen
                                                        </button>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Pictogram */}
                                            {doc.pictogram && doc.pictogram.imageUrl && (
                                                <div className="mt-4">
                                                    <h4 className="text-sm font-medium text-gray-900">Visualization</h4>
                                                    <div className="mt-2">
                                                        <img
                                                            src={doc.pictogram.imageUrl.startsWith('http') ? doc.pictogram.imageUrl : `${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000'}/images${doc.pictogram.imageUrl}`}
                                                            alt="Document visualization"
                                                            className="h-32 w-auto object-contain"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DocumentHistoryPage;