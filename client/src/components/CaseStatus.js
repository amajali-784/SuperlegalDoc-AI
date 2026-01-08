import React, { useState, useEffect, memo } from 'react';
import { updateCaseStatus, addCaseMessage, getUserCases } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import useTranslateText from '../hooks/useTranslateText';

const CaseStatus = () => {
    const { t, language } = useLanguage();
    
    const TranslatedText = memo(({ text, language }) => {
        const translated = useTranslateText(text, language);
        return <>{translated}</>;
    });
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedCase, setSelectedCase] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const [sendingMessage, setSendingMessage] = useState(false);

    useEffect(() => {
        fetchUserCases();
    }, []);

    useEffect(() => {
        // Auto-select the first case if none selected and cases are loaded
        if (cases.length > 0 && !selectedCase) {
            // Ensure the case is valid before selecting
            const firstCase = cases[0];
            if (firstCase && firstCase._id) {
                setSelectedCase(firstCase);
            }
        }
    }, [cases, selectedCase]);

    const fetchUserCases = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getUserCases();

            if (response.data && response.data.success && Array.isArray(response.data.cases)) {
                // Filter out any cases that might have null references
                const validCases = response.data.cases.filter(caseItem =>
                    caseItem &&
                    caseItem._id &&
                    caseItem.advocateId &&
                    caseItem.documentId
                );
                setCases(validCases);
                // Auto-select the first case if none selected
                if (validCases.length > 0 && !selectedCase) {
                    setSelectedCase(validCases[0]);
                }
            } else {
                setCases([]);
            }
        } catch (err) {
            console.error('Error fetching cases:', err);
            setError('Failed to load cases');
            setCases([]);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (caseId, status) => {
        try {
            const response = await updateCaseStatus(caseId, { status });

            if (response.data && response.data.success) {
                // Update the case in state
                setCases(prevCases =>
                    prevCases.map(c =>
                        c._id === caseId ? { ...c, status: response.data.case.status } : c
                    )
                );

                // Update selected case if it's the one being updated
                if (selectedCase && selectedCase._id === caseId) {
                    setSelectedCase({ ...selectedCase, status: response.data.case.status });
                }
            }
        } catch (err) {
            console.error('Error updating case status:', err);
            alert('Failed to update case status');
        }
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim() || !selectedCase) return;

        try {
            setSendingMessage(true);

            const response = await addCaseMessage(selectedCase._id, { text: newMessage });

            if (response.data && response.data.success) {
                // Update the case with the new message
                setCases(prevCases =>
                    prevCases.map(c =>
                        c._id === selectedCase._id
                            ? { ...c, messages: response.data.case.messages }
                            : c
                    )
                );

                // Update selected case
                setSelectedCase({ ...selectedCase, messages: response.data.case.messages });

                // Clear message input
                setNewMessage('');
            }
        } catch (err) {
            console.error('Error sending message:', err);
            alert('Failed to send message');
        } finally {
            setSendingMessage(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'accepted': return 'bg-green-500/20 text-green-300 border-green-500/30';
            case 'rejected': return 'bg-red-500/20 text-red-300 border-red-500/30';
            case 'in_progress': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
            case 'resolved': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
            case 'requested': return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
            default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
        }
    };

    const getStatusBgColor = (status) => {
        switch (status) {
            case 'accepted': return 'bg-green-500/10';
            case 'rejected': return 'bg-red-500/10';
            case 'in_progress': return 'bg-yellow-500/10';
            case 'resolved': return 'bg-blue-500/10';
            case 'requested': return 'bg-purple-500/10';
            default: return 'bg-gray-500/10';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'requested': return t('pending');
            case 'accepted': return t('accepted');
            case 'rejected': return t('rejected');
            case 'in_progress': return t('inProgress');
            case 'resolved': return t('resolved');
            default: return status;
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-400"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-900/30 border border-red-700/50 rounded-xl p-6 text-center">
                <div className="flex justify-center mb-4">
                    <svg className="h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
                <h3 className="text-lg font-medium text-red-300 mb-2">{t('errorLoadingCases')}</h3>
                <p className="text-red-200/80">{error}</p>
                <button
                    onClick={fetchUserCases}
                    className="mt-4 px-4 py-2 bg-red-600/30 hover:bg-red-600/50 text-red-200 rounded-lg transition-colors"
                >
                    {t('retry')}
                </button>
            </div>
        );
    }

    if (cases.length === 0) {
        return (
            <div className="text-center py-12">
                <div className="flex justify-center mb-6">
                    <svg className="h-16 w-16 text-white/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                </div>
                <h3 className="text-xl font-medium text-white mb-2">{t('noCasesFound')}</h3>
                <p className="text-white/70 max-w-md mx-auto mb-6">
                    {t('noCasesConnected')}
                </p>
                <a
                    href="/connect-advocate"
                    className="inline-flex items-center px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors font-medium"
                >
                    {t('connectWithAdvocate')}
                </a>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-white">{t('yourCases')}</h2>
                        <p className="text-white/70 mt-1">{t('manageYourLegalCases')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="bg-indigo-500/20 text-indigo-300 px-3 py-1.5 rounded-lg text-sm font-medium">
                            {cases.length} {t('cases')}
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Cases List */}
                <div className="lg:col-span-1">
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 overflow-hidden">
                        <div className="p-4 border-b border-white/10">
                            <h3 className="font-medium text-white">{t('caseList')}</h3>
                        </div>
                        <div className="divide-y divide-white/10 max-h-[calc(100vh-200px)] overflow-y-auto">
                            {cases.map((caseItem) => (
                                <div
                                    key={caseItem._id}
                                    className={`p-4 cursor-pointer transition-all hover:bg-white/5 ${selectedCase && selectedCase._id === caseItem._id ? 'bg-white/10 border-r-2 border-indigo-400' : ''}`}
                                    onClick={() => setSelectedCase(caseItem)}
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h4 className="text-sm font-semibold text-white truncate">
                                                    {caseItem.advocateId?.name || t('advocate')}
                                                </h4>
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(caseItem.status)}`}>
                                                    {getStatusText(caseItem.status)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-white/70 truncate">
                                                {caseItem.documentId?.filename || t('document')}
                                            </p>
                                            <div className="mt-2 flex items-center text-xs text-white/60">
                                                <svg className="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                {new Date(caseItem.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Case Details */}
                <div className="lg:col-span-2">
                    {selectedCase ? (
                        <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 overflow-hidden">
                            {/* Case Header */}
                            <div className={`p-6 ${getStatusBgColor(selectedCase.status)}`}>
                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="text-xl font-bold text-white">
                                                {t('caseWith')} {selectedCase.advocateId?.name || t('advocate')}
                                            </h3>
                                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(selectedCase.status)}`}>
                                                {getStatusText(selectedCase.status)}
                                            </span>
                                        </div>
                                        <p className="text-white/80">
                                            {t('document')}: {selectedCase.documentId?.filename || t('document')}
                                        </p>
                                        <div className="flex items-center text-sm text-white/70 mt-2">
                                            <svg className="h-4 w-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            {new Date(selectedCase.createdAt).toLocaleString()}
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-sm rounded-lg transition-colors">
                                            {t('viewDocument')}
                                        </button>
                                        <button className="px-3 py-1.5 bg-indigo-600/30 hover:bg-indigo-600/50 text-white text-sm rounded-lg transition-colors">
                                            {t('caseDetails')}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Messages */}
                            <div className="p-6">
                                <div className="flex items-center justify-between mb-6">
                                    <h4 className="text-lg font-semibold text-white">{t('messages')}</h4>
                                    <div className="bg-indigo-500/20 text-indigo-300 px-2.5 py-1 rounded-lg text-sm">
                                        {selectedCase.messages?.length || 0} {t('messages')}
                                    </div>
                                </div>

                                <div className="space-y-5 mb-6 max-h-96 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent scrollbar-thumb-rounded-full">
                                    {selectedCase.messages && selectedCase.messages.length > 0 ? (
                                        selectedCase.messages.map((message) => (
                                            <div
                                                key={message._id}
                                                className={`flex ${message.senderRole === 'user' ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div className={`max-w-[85%] rounded-2xl p-4 ${message.senderRole === 'user' ? 'bg-indigo-600/30 rounded-br-none' : 'bg-white/10 rounded-bl-none'}`}>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <span className={`text-xs font-semibold ${message.senderRole === 'user' ? 'text-indigo-300' : 'text-white/80'}`}>
                                                            {message.senderRole === 'user' ? t('you') : (selectedCase?.advocateId?.name || t('advocate'))}
                                                        </span>
                                                        <span className="text-xs text-white/60">
                                                            {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                    <p className={`text-sm ${message.senderRole === 'user' ? 'text-white' : 'text-white/90'}`}>
                                                        <TranslatedText text={message.text} language={language} />
                                                    </p>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-8">
                                            <div className="flex justify-center mb-4">
                                                <svg className="h-12 w-12 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                                </svg>
                                            </div>
                                            <h3 className="text-lg font-medium text-white mb-1">{t('noMessagesYet')}</h3>
                                            <p className="text-white/70">{t('startConversation')}</p>
                                        </div>
                                    )}
                                </div>

                                {/* Message Input */}
                                {selectedCase && (selectedCase.status === 'accepted' || selectedCase.status === 'in_progress') ? (
                                    <div className="border-t border-white/10 pt-6">
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={newMessage}
                                                onChange={(e) => setNewMessage(e.target.value)}
                                                placeholder={t('typeYourMessage')}
                                                className="flex-1 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent px-4 py-3 sm:text-sm"
                                                onKeyPress={(e) => {
                                                    if (e.key === 'Enter' && !sendingMessage && newMessage.trim()) {
                                                        handleSendMessage();
                                                    }
                                                }}
                                            />
                                            <button
                                                onClick={handleSendMessage}
                                                disabled={sendingMessage || !newMessage.trim()}
                                                className="inline-flex items-center justify-center px-5 py-3 border border-transparent text-sm font-medium rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-all"
                                            >
                                                {sendingMessage ? (
                                                    <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                    </svg>
                                                ) : (
                                                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                                    </svg>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="border-t border-white/10 pt-6 text-center">
                                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
                                            <div className="flex justify-center mb-2">
                                                <svg className="h-6 w-6 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                                </svg>
                                            </div>
                                            <h3 className="text-sm font-medium text-yellow-300 mb-1">{t('messagingNotAvailable')}</h3>
                                            <p className="text-xs text-yellow-200/80">
                                                {t('messagingAvailable')}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-12 text-center">
                            <div className="flex justify-center mb-6">
                                <svg className="h-16 w-16 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-medium text-white mb-2">{t('selectACase')}</h3>
                            <p className="text-white/70 max-w-md mx-auto">
                                {t('chooseCaseFromList')}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CaseStatus;