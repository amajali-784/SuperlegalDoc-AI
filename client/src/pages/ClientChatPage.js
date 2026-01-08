import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getAdvocateCases, addCaseMessage } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const ClientChatPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { t, language, changeLanguage } = useLanguage();
    const [cases, setCases] = useState([]);
    const [selectedCase, setSelectedCase] = useState(null);
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const messagesEndRef = useRef(null);

    useEffect(() => {
        fetchCases();
    }, []);

    useEffect(() => {
        // Check if a caseId is provided in the URL
        const urlParams = new URLSearchParams(location.search);
        const caseId = urlParams.get('caseId');

        if (caseId && cases.length > 0) {
            const caseToSelect = cases.find(c => c._id === caseId);
            if (caseToSelect) {
                setSelectedCase(caseToSelect);
            }
        }
    }, [location.search, cases]);

    useEffect(() => {
        scrollToBottom();
    }, [selectedCase]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const fetchCases = async () => {
        try {
            setLoading(true);
            const res = await getAdvocateCases();
            if (res.data && res.data.success && Array.isArray(res.data.cases)) {
                setCases(res.data.cases);
            }
        } catch (err) {
            console.error('Failed to fetch cases:', err);
            setError(t('failedToLoadCases'));
        } finally {
            setLoading(false);
        }
    };

    const handleCaseSelect = (caseItem) => {
        setSelectedCase(caseItem);
    };

    const handleSendMessage = async () => {
        if (!message.trim() || !selectedCase || sending) return;

        try {
            setSending(true);
            const res = await addCaseMessage(selectedCase._id, { text: message });

            if (res.data && res.data.success) {
                // Update the selected case with the new message
                const updatedCase = {
                    ...selectedCase,
                    messages: res.data.case.messages
                };
                setSelectedCase(updatedCase);

                // Update the case in the cases list
                setCases(cases.map(c => c._id === selectedCase._id ? updatedCase : c));

                setMessage('');
            }
        } catch (err) {
            console.error('Failed to send message:', err);
            setError(t('failedToSendMessage'));
        } finally {
            setSending(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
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

                <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-center py-12">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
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
                {/* Header */}
                <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 mb-6">
                    <div className="px-6 py-5 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-white">{t('clientCommunication')}</h1>
                            <p className="mt-1 text-sm text-white/80">{t('chatWithClients')}</p>
                        </div>
                        <div className="mt-4 sm:mt-0 flex space-x-3">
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
                                onClick={() => navigate('/advocate/dashboard')}
                                className="inline-flex items-center px-4 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
                            >
                                {t('backToDashboard')}
                            </button>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="bg-red-500/20 border border-red-400/30 rounded-md p-4 mb-6">
                        <p className="text-white text-sm">{error}</p>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-200px)]">
                    {/* Cases List */}
                    <div className="lg:col-span-1 bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
                        <div className="px-6 py-5 sm:px-6 border-b border-white/10">
                            <h2 className="text-lg font-medium text-white">{t('clientCases')}</h2>
                        </div>
                        <div className="divide-y divide-white/10 overflow-y-auto h-[calc(100%-56px)]">
                            {cases.length === 0 ? (
                                <div className="px-6 py-8 text-center">
                                    <p className="text-white/80">{t('noCasesAvailable')}</p>
                                </div>
                            ) : (
                                cases.map((caseItem) => (
                                    <div
                                        key={caseItem._id}
                                        className={`px-6 py-4 cursor-pointer hover:bg-white/5 transition-colors ${selectedCase && selectedCase._id === caseItem._id ? 'bg-white/10' : ''
                                            }`}
                                        onClick={() => handleCaseSelect(caseItem)}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-medium text-white">
                                                    {caseItem.userId?.name || t('user')}
                                                </p>
                                                <p className="text-sm text-white/80 truncate">
                                                    {caseItem.documentId?.filename || t('document')}
                                                </p>
                                            </div>
                                            <div className="flex-shrink-0">
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-white border border-white/20">
                                                    {caseItem.status}
                                                </span>
                                            </div>
                                        </div>
                                        {caseItem.messages && caseItem.messages.length > 0 && (
                                            <p className="mt-1 text-xs text-white/60 truncate">
                                                {caseItem.messages[caseItem.messages.length - 1].text}
                                            </p>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Chat Area */}
                    <div className="lg:col-span-3 bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 flex flex-col">
                        {selectedCase ? (
                            <>
                                <div className="px-6 py-5 sm:px-6 border-b border-white/10">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h2 className="text-lg font-medium text-white">
                                                {t('chatWith')} {selectedCase.userId?.name || t('user')}
                                            </h2>
                                            <p className="text-sm text-white/80">
                                                {t('regarding')}: {selectedCase.documentId?.filename || t('document')}
                                            </p>
                                        </div>
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={() => navigate('/advocate/document-review?caseId=' + selectedCase._id)}
                                                className="inline-flex items-center px-3 py-2 border border-white/20 shadow-sm text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 transition-colors"
                                            >
                                                {t('viewDocument')}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto p-4 bg-white/5">
                                    {selectedCase.messages && selectedCase.messages.length > 0 ? (
                                        <div className="space-y-4">
                                            {selectedCase.messages.map((msg) => (
                                                <div
                                                    key={msg._id}
                                                    className={`flex ${msg.senderRole === 'advocate' ? 'justify-end' : 'justify-start'}`}
                                                >
                                                    <div
                                                        className={`max-w-xs md:max-w-md lg:max-w-lg rounded-lg px-4 py-2 ${msg.senderRole === 'advocate'
                                                            ? 'bg-indigo-600 text-white'
                                                            : 'bg-white/10 border border-white/10 text-white'
                                                            }`}
                                                    >
                                                        <p className="text-sm">{msg.text}</p>
                                                        <p
                                                            className={`text-xs mt-1 ${msg.senderRole === 'advocate' ? 'text-indigo-200' : 'text-white/70'
                                                                }`}
                                                        >
                                                            {new Date(msg.createdAt).toLocaleTimeString([], {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            })}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                            <div ref={messagesEndRef} />
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-center h-full">
                                            <div className="text-center">
                                                <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                                </svg>
                                                <h3 className="mt-2 text-sm font-medium text-white">{t('noMessagesYet')}</h3>
                                                <p className="mt-1 text-sm text-white/80">
                                                    {t('startConversationWith')} {selectedCase.userId?.name || t('yourClient')}.
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="border-t border-white/10 p-4">
                                    <div className="flex">
                                        <div className="flex-1 mr-3">
                                            <textarea
                                                value={message}
                                                onChange={(e) => setMessage(e.target.value)}
                                                onKeyPress={handleKeyPress}
                                                placeholder={t('typeYourMessage')}
                                                className="block w-full rounded-lg border border-white/20 bg-white/10 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
                                                rows="2"
                                            />
                                        </div>
                                        <button
                                            onClick={handleSendMessage}
                                            disabled={sending || !message.trim()}
                                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
                                        >
                                            {sending ? t('sending') : t('send')}
                                        </button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="flex items-center justify-center h-full">
                                <div className="text-center">
                                    <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                    </svg>
                                    <h3 className="mt-2 text-sm font-medium text-white">{t('noClientSelected')}</h3>
                                    <p className="mt-1 text-sm text-white/80">
                                        {t('selectClientToChat')}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClientChatPage;