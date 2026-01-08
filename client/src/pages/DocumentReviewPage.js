import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdvocateCases, getDocumentByIdForAdvocate, getDocumentFileUrl } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const DocumentReviewPage = () => {
    const navigate = useNavigate();
    const { t, language, changeLanguage } = useLanguage();
    const [cases, setCases] = useState([]);
    const [selectedCase, setSelectedCase] = useState(null);
    const [documentDetails, setDocumentDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [documentLoading, setDocumentLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchCases();
    }, []);

    useEffect(() => {
        if (selectedCase) {
            fetchDocumentDetails(selectedCase.documentId._id || selectedCase.documentId);
        }
    }, [selectedCase]);

    const fetchCases = async () => {
        try {
            setLoading(true);
            const res = await getAdvocateCases();
            if (res.data && res.data.success && Array.isArray(res.data.cases)) {
                setCases(res.data.cases);
                // Auto-select first case if available
                if (res.data.cases.length > 0 && !selectedCase) {
                    setSelectedCase(res.data.cases[0]);
                }
            }
        } catch (err) {
            console.error('Failed to fetch cases:', err);
            setError(t('failedToLoadCases'));
        } finally {
            setLoading(false);
        }
    };

    const fetchDocumentDetails = async (documentId) => {
        try {
            setDocumentLoading(true);
            const res = await getDocumentByIdForAdvocate(documentId);
            setDocumentDetails(res.data);
        } catch (err) {
            console.error('Failed to fetch document details:', err);
            setError(t('failedToLoadDocumentDetails'));
        } finally {
            setDocumentLoading(false);
        }
    };

    const handleCaseSelect = (caseItem) => {
        setSelectedCase(caseItem);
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
                            <h1 className="text-2xl font-bold text-white">{t('documentReview')}</h1>
                            <p className="mt-1 text-sm text-white/80">{t('reviewSharedDocuments')}</p>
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

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Cases List */}
                    <div className="lg:col-span-1">
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
                            <div className="px-6 py-5 sm:px-6 border-b border-white/10">
                                <h2 className="text-lg font-medium text-white">{t('clientCases')}</h2>
                            </div>
                            <div className="divide-y divide-white/10 max-h-96 overflow-y-auto">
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
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Document Details and Chat */}
                    <div className="lg:col-span-2">
                        <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
                            {selectedCase ? (
                                <>
                                    <div className="px-6 py-5 sm:px-6 border-b border-white/10">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h2 className="text-lg font-medium text-white">
                                                    {selectedCase.documentId?.filename || t('document')}
                                                </h2>
                                                <p className="mt-1 text-sm text-white/80">
                                                    {t('client')}: {selectedCase.userId?.name || t('user')}
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => navigate('/advocate/client-chat?caseId=' + selectedCase._id)}
                                                className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                                            >
                                                {t('openChat')}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="p-6">
                                        {documentLoading ? (
                                            <div className="flex justify-center py-8">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                                            </div>
                                        ) : documentDetails ? (
                                            <div className="space-y-6">
                                                {/* Document Preview */}
                                                <div>
                                                    <h3 className="text-md font-medium text-white mb-3">{t('documentPreview')}</h3>
                                                    <div className="bg-white/10 rounded-lg p-4 border border-white/10">
                                                        <div className="flex justify-center">
                                                            {documentDetails?.contentType?.startsWith('image/') ? (
                                                                <img
                                                                    src={getDocumentFileUrl(documentDetails?._id)}
                                                                    alt={t('documentPreview')}
                                                                    className="max-h-64 rounded-md"
                                                                />
                                                            ) : documentDetails?.contentType === 'application/pdf' ? (
                                                                <div className="text-center">
                                                                    <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                                    </svg>
                                                                    <p className="mt-2 text-sm text-white/80">{t('pdfDocument')}</p>
                                                                    <a
                                                                        href={getDocumentFileUrl(documentDetails?._id)}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="mt-2 inline-flex items-center px-3 py-1 border border-white/20 text-xs font-medium rounded text-white bg-white/10 hover:bg-white/20 transition-colors"
                                                                    >
                                                                        {t('viewPdf')}
                                                                    </a>
                                                                </div>
                                                            ) : (
                                                                <div className="text-center">
                                                                    <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                                    </svg>
                                                                    <p className="mt-2 text-sm text-white/80">{t('documentFile')}</p>
                                                                    <a
                                                                        href={getDocumentFileUrl(documentDetails?._id)}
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
                                                </div>

                                                {/* Forensic Report */}
                                                {documentDetails?.forensicReport && (
                                                    <div>
                                                        <h3 className="text-md font-medium text-white mb-3">{t('forensicReport')}</h3>
                                                        <div className="bg-white/10 rounded-lg p-4 border border-white/10">
                                                            <div className="flex items-center justify-between">
                                                                <span className="text-sm font-medium text-white">{t('authenticityScore')}</span>
                                                                <span className="text-lg font-bold text-white">
                                                                    {documentDetails.forensicReport.score !== undefined && documentDetails.forensicReport.score !== null
                                                                        ? `${Math.round(documentDetails.forensicReport.score)}%`
                                                                        : 'N/A'}
                                                                </span>
                                                            </div>
                                                            <p className="mt-2 text-sm text-white/80">
                                                                {t('verdict')}: {documentDetails.forensicReport.verdict || 'N/A'}
                                                            </p>
                                                            {documentDetails.forensicReport.reasons && documentDetails.forensicReport.reasons.length > 0 && (
                                                                <div className="mt-3">
                                                                    <p className="text-sm font-medium text-white">{t('analysisReasons')}:</p>
                                                                    <ul className="mt-1 list-disc pl-5 space-y-1">
                                                                        {documentDetails.forensicReport.reasons.map((reason, index) => (
                                                                            <li key={index} className="text-sm text-white/80">{reason}</li>
                                                                        ))}
                                                                    </ul>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Document Summary */}
                                                {documentDetails?.summary && (
                                                    <div>
                                                        <h3 className="text-md font-medium text-white mb-3">{t('documentSummary')}</h3>
                                                        <div className="bg-white/10 rounded-lg p-4 border border-white/10">
                                                            <p className="text-sm text-white whitespace-pre-wrap">
                                                                {documentDetails.summary.overview || documentDetails.summary.fullText || t('summaryNotAvailable')}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Pictogram */}
                                                {documentDetails?.pictogram?.imageUrl && (
                                                    <div>
                                                        <h3 className="text-md font-medium text-white mb-3">{t('visualSummary')}</h3>
                                                        <div className="bg-white/10 rounded-lg p-4 border border-white/10">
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
                                                                <p className="mt-2 text-sm text-white/80">
                                                                    {documentDetails.pictogram.description}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8">
                                                <p className="text-white/80">{t('selectCaseToViewDetails')}</p>
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="text-center py-12">
                                    <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <h3 className="mt-2 text-sm font-medium text-white">{t('noCaseSelected')}</h3>
                                    <p className="mt-1 text-sm text-white/80">
                                        {t('selectCaseFromList')}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DocumentReviewPage;