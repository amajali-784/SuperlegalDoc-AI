import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdvocateCases, updateCaseStatus, addCaseMessage, getDocumentFileUrl } from '../utils/api';
import { getDocumentByIdForAdvocate } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const AdvocateDashboard = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedCase, setSelectedCase] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const [sendingMessage, setSendingMessage] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [documentDetails, setDocumentDetails] = useState(null);
    const [documentLoading, setDocumentLoading] = useState(false);

    useEffect(() => {
        fetchAdvocateCases();
    }, []);

    useEffect(() => {
        if (selectedCase && selectedCase.documentId) {
            // Safely access _id property
            const documentId = selectedCase.documentId._id || selectedCase.documentId;
            // Additional check to ensure documentId is valid
            if (documentId && typeof documentId === 'string') {
                fetchDocumentDetails(documentId);
            } else {
                setDocumentDetails(null);
            }
        } else {
            setDocumentDetails(null);
        }
    }, [selectedCase]);

    const fetchAdvocateCases = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getAdvocateCases();

            if (response.data && response.data.success && Array.isArray(response.data.cases)) {
                // Filter out any cases that might have null references
                const validCases = response.data.cases.filter(caseItem =>
                    caseItem &&
                    caseItem._id &&
                    caseItem.userId &&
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

    const fetchDocumentDetails = async (documentId) => {
        try {
            setDocumentLoading(true);
            const response = await getDocumentByIdForAdvocate(documentId);
            setDocumentDetails(response.data);
        } catch (err) {
            console.error('Error fetching document details:', err);
            setDocumentDetails(null);
        } finally {
            setDocumentLoading(false);
        }
    };

    const handleStatusUpdate = async (caseId, status) => {
        // Validate status value
        const validStatuses = ['requested', 'accepted', 'rejected', 'in_progress', 'resolved'];
        if (!validStatuses.includes(status)) {
            console.error('Invalid status value:', status);
            alert('Invalid status value');
            return;
        }

        try {
            setUpdatingStatus(true);
            console.log('Updating case status:', { caseId, status });

            const response = await updateCaseStatus(caseId, { status });
            console.log('API response:', response);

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

                // Show success message
                alert(`Case status updated to ${status}`);
            } else {
                console.error('API returned unsuccessful response:', response);
                alert('Failed to update case status');
            }
        } catch (err) {
            console.error('Error updating case status:', err);
            alert('Failed to update case status');
        } finally {
            setUpdatingStatus(false);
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
            case 'accepted': return 'bg-green-100 text-green-800';
            case 'rejected': return 'bg-red-100 text-red-800';
            case 'in_progress': return 'bg-yellow-100 text-yellow-800';
            case 'resolved': return 'bg-blue-100 text-blue-800';
            default: return 'bg-gray-100 text-gray-800';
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
            <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <p className="text-red-800 text-sm">{error}</p>
            </div>
        );
    }

    if (cases.length === 0) {
        return (
            <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">{t('noCasesFound')}</h3>
                <p className="mt-1 text-sm text-gray-500">
                    {t('noCaseRequests')}
                </p>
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
                {/* Dashboard Actions */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div
                        onClick={() => navigate('/advocate/case-management')}
                        className="bg-white/10 backdrop-blur-sm p-6 rounded-xl shadow-xl border border-white/10 hover:shadow-2xl transition-all cursor-pointer transform hover:-translate-y-1"
                    >
                        <div className="flex items-center">
                            <div className="flex-shrink-0 bg-indigo-500/20 rounded-xl p-3">
                                <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <h3 className="text-lg font-medium text-white">{t('caseManagement')}</h3>
                                <p className="text-sm text-white/80">{t('viewManageCases')}</p>
                            </div>
                        </div>
                    </div>

                    <div
                        onClick={() => navigate('/advocate/assistant')}
                        className="bg-white/10 backdrop-blur-sm p-6 rounded-xl shadow-xl border border-white/10 hover:shadow-2xl transition-all cursor-pointer transform hover:-translate-y-1"
                    >
                        <div className="flex items-center">
                            <div className="flex-shrink-0 bg-purple-500/20 rounded-xl p-3">
                                <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <h3 className="text-lg font-medium text-white">{t('aiAssistant')}</h3>
                                <p className="text-sm text-white/80">{t('getLegalAssistance')}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white/10 backdrop-blur-sm p-6 rounded-xl shadow-xl border border-white/10">
                        <div className="flex items-center">
                            <div className="flex-shrink-0 bg-green-500/20 rounded-xl p-3">
                                <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            </div>
                            <div className="ml-4">
                                <h3 className="text-lg font-medium text-white">{t('documentReview')}</h3>
                                <p className="text-sm text-white/80">{t('reviewSharedDocuments')}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Cases List */}
                    <div className="lg:col-span-1">
                        <h3 className="text-lg font-medium text-white mb-4 drop-shadow-lg">{t('caseRequests')}</h3>
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
                            <ul className="divide-y divide-white/10">
                                {cases.map((caseItem) => (
                                    <li
                                        key={caseItem._id}
                                        className={`px-6 py-4 hover:bg-white/5 cursor-pointer transition-colors ${selectedCase && selectedCase._id === caseItem._id ? 'bg-white/10' : ''}`}
                                        onClick={() => setSelectedCase(caseItem)}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-medium text-white">
                                                    {caseItem.userId?.name || t('user')}
                                                </p>
                                                <p className="text-sm text-white/80">
                                                    {caseItem.documentId?.filename || t('document')}
                                                </p>
                                            </div>
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(caseItem?.status)}`}>
                                                {getStatusText(caseItem?.status)}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Case Details */}
                    <div className="lg:col-span-2">
                        {selectedCase ? (
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
                                <div className="px-6 py-4 border-b border-white/10">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-lg font-medium text-white">
                                                {t('caseFrom')} {selectedCase.userId?.name || t('user')}
                                            </h3>
                                            <p className="text-sm text-white/80">
                                                {t('document')}: {selectedCase.documentId?.filename || t('document')}
                                            </p>
                                            <p className="text-xs text-white/70 mt-1">
                                                {t('phone')}: {selectedCase.userId?.phone || 'N/A'}
                                            </p>
                                        </div>
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(selectedCase?.status)}`}>
                                            {getStatusText(selectedCase?.status)}
                                        </span>
                                    </div>

                                    {/* Status Actions */}
                                    {selectedCase && selectedCase.status === 'requested' && (
                                        <div className="mt-4 flex space-x-3">
                                            <button
                                                onClick={() => handleStatusUpdate(selectedCase._id, 'accepted')}
                                                disabled={updatingStatus}
                                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 transition-colors"
                                            >
                                                {updatingStatus ? t('accepting') : t('accept')}
                                            </button>
                                            <button
                                                onClick={() => handleStatusUpdate(selectedCase._id, 'rejected')}
                                                disabled={updatingStatus}
                                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 transition-colors"
                                            >
                                                {updatingStatus ? t('rejecting') : t('reject')}
                                            </button>
                                        </div>
                                    )}

                                    {selectedCase && (selectedCase.status === 'accepted' || selectedCase.status === 'in_progress') && (
                                        <div className="mt-4 flex space-x-3">
                                            {selectedCase.status === 'accepted' && (
                                                <button
                                                    onClick={() => handleStatusUpdate(selectedCase._id, 'in_progress')}
                                                    disabled={updatingStatus}
                                                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 disabled:opacity-50 transition-colors"
                                                >
                                                    {updatingStatus ? t('updating') : t('markInProgress')}
                                                </button>
                                            )}
                                            <button
                                                onClick={() => handleStatusUpdate(selectedCase._id, 'resolved')}
                                                disabled={updatingStatus}
                                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
                                            >
                                                {updatingStatus ? t('updating') : t('markResolved')}
                                            </button>
                                        </div>
                                    )}

                                    {selectedCase && selectedCase.status === 'in_progress' && (
                                        <div className="mt-4 flex space-x-3">
                                            <button
                                                onClick={() => handleStatusUpdate(selectedCase._id, 'resolved')}
                                                disabled={updatingStatus}
                                                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 transition-colors"
                                            >
                                                {updatingStatus ? t('updating') : t('markResolved')}
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Document Details */}
                                <div className="p-6 border-b border-white/10">
                                    <h4 className="text-md font-medium text-white mb-3">{t('documentDetails')}</h4>
                                    {documentLoading ? (
                                        <div className="flex justify-center py-4">
                                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                                        </div>
                                    ) : documentDetails ? (
                                        <div className="space-y-4">
                                            {/* Document Preview */}
                                            <div className="bg-white/10 p-4 rounded-lg border border-white/10">
                                                <h5 className="text-sm font-medium text-white mb-2">{t('documentPreview')}</h5>
                                                <div className="flex justify-center">
                                                    {documentDetails?.contentType?.startsWith('image/') ? (
                                                        <div className="text-center">
                                                            {(() => {
                                                                const fileUrl = getDocumentFileUrl(documentDetails?._id, true);
                                                                return (
                                                                    <img
                                                                        src={fileUrl}
                                                                        alt={t('documentPreview')}
                                                                        className="max-h-96 w-auto rounded-md shadow-lg object-contain"
                                                                        style={{ maxWidth: '100%' }}
                                                                        onError={(e) => {
                                                                            console.error('Failed to load image:', e);
                                                                            // Replace with error content
                                                                            e.target.style.display = 'none';
                                                                            const errorDiv = window.document.createElement('div');
                                                                            errorDiv.className = 'text-center';
                                                                            const downloadUrl = getDocumentFileUrl(documentDetails?._id, true);
                                                                            errorDiv.innerHTML = `
                                                                                <svg class="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                                                </svg>
                                                                                <p class="mt-2 text-sm text-white/80">Image Preview Not Available</p>
                                                                                <a href="${downloadUrl}" class="mt-2 inline-flex items-center px-3 py-1 border border-white/20 text-xs font-medium rounded text-white bg-white/10 hover:bg-white/20 transition-colors" target="_blank" rel="noopener noreferrer">
                                                                                    Download File
                                                                                </a>
                                                                            `;
                                                                            e.target.parentElement.appendChild(errorDiv);
                                                                        }}
                                                                    />
                                                                );
                                                            })()}
                                                        </div>
                                                    ) : documentDetails?.contentType === 'application/pdf' ? (
                                                        <div className="w-full h-full flex flex-col items-center justify-center">
                                                            <iframe
                                                                src={getDocumentFileUrl(documentDetails?._id, true)}
                                                                className="w-full h-full border-0 rounded-md"
                                                                title={t('documentPreview')}
                                                                style={{ minHeight: '500px' }}
                                                                onError={(e) => {
                                                                    console.error('Failed to load PDF in iframe:', e);
                                                                    e.target.style.display = 'none';
                                                                    const errorDiv = document.createElement('div');
                                                                    errorDiv.className = 'text-center';
                                                                    errorDiv.innerHTML = `
                                                                        <svg class="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                                        </svg>
                                                                        <p class="mt-2 text-sm text-white/80">${t('pdfDocument')}</p>
                                                                        <a href="${getDocumentFileUrl(documentDetails?._id, true)}" target="_blank" rel="noopener noreferrer" class="mt-2 inline-flex items-center px-3 py-1 border border-white/20 text-xs font-medium rounded text-white bg-white/10 hover:bg-white/20 transition-colors">
                                                                            ${t('viewPdf')}
                                                                        </a>
                                                                    `;
                                                                    e.target.parentElement.appendChild(errorDiv);
                                                                }}
                                                            />
                                                            <div className="mt-2">
                                                                <a
                                                                    href={getDocumentFileUrl(documentDetails?._id, true)}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center px-3 py-1 border border-white/20 text-xs font-medium rounded text-white bg-white/10 hover:bg-white/20 transition-colors"
                                                                >
                                                                    <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                                    </svg>
                                                                    {t('downloadPdf')}
                                                                </a>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="text-center">
                                                            <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                            </svg>
                                                            <p className="mt-2 text-sm text-white/80">{t('documentFile')}</p>
                                                            <a
                                                                href={getDocumentFileUrl(documentDetails?._id, true)}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="mt-2 inline-flex items-center px-3 py-1 border border-white/20 text-xs font-medium rounded text-white bg-white/10 hover:bg-white/20 transition-colors"
                                                            >
                                                                {t('downloadFile')}
                                                            </a>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="mt-3">
                                                    <p className="text-sm font-medium text-white">{documentDetails?.filename || 'N/A'}</p>
                                                    <p className="text-sm text-white/80">{t('type')}: {documentDetails?.docType || 'N/A'}</p>
                                                    {documentDetails?.size && (
                                                        <p className="text-sm text-white/80">
                                                            {t('size')}: {(documentDetails.size / 1024 / 1024).toFixed(2)} MB
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Forensic Report */}
                                            {documentDetails?.forensicReport && (
                                                <div className="bg-purple-500/20 p-4 rounded-lg border border-purple-400/30">
                                                    <h5 className="text-sm font-medium text-white mb-2">{t('forensicAnalysis')}</h5>
                                                    <div className="space-y-2">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-sm text-white/90">{t('authenticityScore')}:</span>
                                                            <span className="text-lg font-bold text-white">
                                                                {documentDetails.forensicReport.score !== undefined && documentDetails.forensicReport.score !== null
                                                                    ? `${Math.round(documentDetails.forensicReport.score)}%`
                                                                    : 'N/A'}
                                                            </span>
                                                        </div>
                                                        <p className="text-sm text-white/90">
                                                            {t('verdict')}: {documentDetails.forensicReport.verdict || 'N/A'}
                                                        </p>
                                                        {documentDetails.forensicReport.reasons && documentDetails.forensicReport.reasons.length > 0 && (
                                                            <div>
                                                                <p className="text-sm font-medium text-white">{t('analysisReasons')}:</p>
                                                                <ul className="mt-1 list-disc pl-5 space-y-1">
                                                                    {documentDetails.forensicReport.reasons.map((reason, index) => (
                                                                        <li key={index} className="text-sm text-white/90">{reason}</li>
                                                                    ))}
                                                                </ul>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Summary */}
                                            {selectedCase?.permissions?.summary && documentDetails?.summary && (
                                                <div className="bg-blue-500/20 p-4 rounded-lg border border-blue-400/30">
                                                    <h5 className="text-sm font-medium text-white mb-2">{t('documentSummary')}</h5>
                                                    <p className="text-sm text-white/90 whitespace-pre-wrap">
                                                        {documentDetails.summary.overview || documentDetails.summary.fullText || t('summaryNotAvailable')}
                                                    </p>
                                                </div>
                                            )}

                                            {/* Pictogram */}
                                            {selectedCase?.permissions?.pictogram && documentDetails?.pictogram && documentDetails.pictogram.imageUrl && (
                                                <div className="bg-green-500/20 p-4 rounded-lg border border-green-400/30">
                                                    <h5 className="text-sm font-medium text-white mb-2">{t('visualSummary')}</h5>
                                                    <div className="flex justify-center">
                                                        <img
                                                            src={
                                                                documentDetails.pictogram.imageUrl.startsWith('http')
                                                                    ? documentDetails.pictogram.imageUrl
                                                                    : documentDetails.pictogram.imageUrl.startsWith('/images')
                                                                        ? `${process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000'}${documentDetails.pictogram.imageUrl}`
                                                                        : `/images${documentDetails.pictogram.imageUrl}`
                                                            }
                                                            alt={t('visualRepresentation')}
                                                            className="max-h-64 rounded-lg shadow-md"
                                                            onError={(e) => {
                                                                console.error('Failed to load pictogram:', e);
                                                                e.target.style.display = 'none';
                                                            }}
                                                        />
                                                    </div>
                                                    {documentDetails.pictogram.description && (
                                                        <p className="mt-2 text-sm text-white/90">
                                                            {documentDetails.pictogram.description}
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-center py-4">
                                            <p className="text-sm text-white/80">{t('documentDetailsNotAvailable')}</p>
                                        </div>
                                    )}

                                    {/* Permissions */}
                                    <div className="mt-4">
                                        <h4 className="text-md font-medium text-white mb-2">{t('sharedPermissions')}</h4>
                                        <div className="flex flex-wrap gap-2">
                                            {selectedCase?.permissions?.summary && (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/30 text-white border border-blue-400/30">
                                                    {t('summary')}
                                                </span>
                                            )}
                                            {selectedCase?.permissions?.pictogram && (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-500/30 text-white border border-green-400/30">
                                                    {t('pictogram')}
                                                </span>
                                            )}
                                            {selectedCase?.permissions?.forensic && (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-500/30 text-white border border-purple-400/30">
                                                    {t('forensic')}
                                                </span>
                                            )}
                                            {selectedCase?.permissions?.raw && (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-500/30 text-white border border-yellow-400/30">
                                                    {t('rawDocument')}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Messages */}
                                <div className="p-6">
                                    <h4 className="text-md font-medium text-white mb-4">{t('messages')}</h4>

                                    <div className="space-y-4 mb-6 max-h-64 overflow-y-auto">
                                        {selectedCase && selectedCase.messages && selectedCase.messages.length > 0 ? (
                                            selectedCase.messages.map((message) => (
                                                <div
                                                    key={message._id}
                                                    className={`rounded-lg p-4 ${message.senderRole === 'advocate' ? 'bg-indigo-500/20 ml-4' : 'bg-white/10 mr-4'}`}
                                                >
                                                    <div className="flex items-start">
                                                        <div className="flex-shrink-0">
                                                            <div className={`h-8 w-8 rounded-full flex items-center justify-center ${message.senderRole === 'advocate' ? 'bg-indigo-500/30' : 'bg-white/20'}`}>
                                                                <span className={`text-xs font-medium text-white`}>
                                                                    {message.senderRole === 'advocate' ? t('you')[0] : t('user')[0]}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <div className="ml-3">
                                                            <div className="text-sm font-medium text-white">
                                                                {message.senderRole === 'advocate' ? t('you') : (selectedCase?.userId?.name || t('user'))}
                                                            </div>
                                                            <div className="mt-1 text-sm text-white/90">
                                                                {message.text}
                                                            </div>
                                                            <div className="mt-1 text-xs text-white/70">
                                                                {new Date(message.createdAt).toLocaleString()}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-center py-4">
                                                <p className="text-sm text-white/80">{t('noMessagesYet')}</p>
                                            </div>
                                        )}
                                    </div>

                                    {/* Message Input */}
                                    {selectedCase && (selectedCase.status === 'accepted' || selectedCase.status === 'in_progress') && (
                                        <div className="border-t border-white/10 pt-4">
                                            <div className="flex">
                                                <input
                                                    type="text"
                                                    value={newMessage}
                                                    onChange={(e) => setNewMessage(e.target.value)}
                                                    placeholder={t('typeYourMessage')}
                                                    className="flex-1 rounded-l-md bg-white/10 border border-white/20 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
                                                    onKeyPress={(e) => {
                                                        if (e.key === 'Enter' && !sendingMessage) {
                                                            handleSendMessage();
                                                        }
                                                    }}
                                                />
                                                <button
                                                    onClick={handleSendMessage}
                                                    disabled={sendingMessage || !newMessage.trim()}
                                                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-r-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
                                                >
                                                    {sendingMessage ? t('sending') : t('send')}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 p-8 text-center">
                                <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <h3 className="mt-2 text-sm font-medium text-white">{t('selectACase')}</h3>
                                <p className="mt-1 text-sm text-white/80">
                                    {t('chooseCaseFromList')}
                                </p>
                            </div>
                        )
                        }
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdvocateDashboard;