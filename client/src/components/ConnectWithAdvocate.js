import React, { useState, useEffect, memo } from 'react';
import { createCase } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import useTranslateText from '../hooks/useTranslateText';

const ConnectWithAdvocate = ({ advocate, document, onClose, onConnectionSuccess }) => {
    const { t, language } = useLanguage();
    
    const TranslatedText = memo(({ text, language }) => {
        const translated = useTranslateText(text, language);
        return <>{translated}</>;
    });
    const [permissions, setPermissions] = useState({
        raw: false,
        summary: true,
        pictogram: true,
        forensic: false
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    // Debugging: Log the advocate data to see what's being passed
    useEffect(() => {
        console.log('Advocate data received:', advocate);
        // Log specific fields to see what's available
        if (advocate) {
            console.log('Advocate name:', advocate.name);
            console.log('Advocate specialization:', advocate.specialization);
            console.log('Advocate speciality:', advocate.speciality);
            console.log('Advocate expertise:', advocate.expertise);
            console.log('Advocate practiceArea:', advocate.practiceArea);
            console.log('Advocate areaOfExpertise:', advocate.areaOfExpertise);
            console.log('Advocate practice_area:', advocate.practice_area);
            console.log('All advocate properties:', Object.keys(advocate));

            // Log the actual values
            console.log('Actual specialization value:', advocate.specialization);
            console.log('Actual specialization type:', typeof advocate.specialization);
        }
    }, [advocate]);

    const handlePermissionChange = (permission) => {
        setPermissions(prev => ({
            ...prev,
            [permission]: !prev[permission]
        }));
    };

    const handleConnect = async () => {
        try {
            setLoading(true);
            setError('');

            // Create case with document and advocate
            const caseData = {
                documentId: document._id,
                advocateId: advocate._id,
                permissions
            };

            const response = await createCase(caseData);

            if (response.data && response.data.success) {
                setSuccess(true);
                // Notify parent component of successful connection
                if (onConnectionSuccess) {
                    onConnectionSuccess(response.data.case);
                }
                // Close after a short delay
                setTimeout(() => {
                    onClose();
                }, 2000);
            } else {
                setError(t('failedToConnectWithAdvocate'));
            }
        } catch (err) {
            console.error('Error connecting with advocate:', err);
            setError(err.response?.data?.msg || t('failedToConnectWithAdvocate'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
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

            <div className="relative w-full max-w-2xl bg-white/10 backdrop-blur-sm border border-white/10 rounded-2xl shadow-2xl">
                <div className="p-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold text-white">
                            {t('connectWithAdvocate')}
                        </h3>
                        <button
                            onClick={onClose}
                            className="text-white/80 hover:text-white"
                        >
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {success ? (
                        <div className="mt-6">
                            <div className="rounded-lg bg-green-500/20 p-4 border border-green-400/30">
                                <div className="flex">
                                    <div className="flex-shrink-0">
                                        <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                    <div className="ml-3">
                                        <p className="text-sm font-medium text-white">
                                            {t('requestSentSuccessfully')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="mt-6">
                                <div className="bg-white/10 p-5 rounded-xl border border-white/10">
                                    <div className="flex items-center">
                                        <div className="flex-shrink-0">
                                            <div className="h-12 w-12 rounded-full bg-indigo-500/20 flex items-center justify-center">
                                                <span className="text-white font-medium text-lg">
                                                    {advocate.name.charAt(0).toUpperCase()}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="ml-4">
                                            <h4 className="text-lg font-medium text-white"><TranslatedText text={advocate.name} language={language} /></h4>
                                            <p className="text-sm font-medium text-indigo-300">
                                                {/* Check for different possible field names for specialization */}
                                                <TranslatedText text={advocate.specialization ||
                                                    advocate.speciality ||
                                                    advocate.expertise ||
                                                    advocate.practiceArea ||
                                                    advocate.areaOfExpertise ||
                                                    advocate.practice_area ||
                                                    'Specialization not specified'} language={language} />
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-3 text-sm text-white/80">
                                        <p>{t('location')}: <TranslatedText text={advocate.city || t('notSpecified')} language={language} />, <TranslatedText text={advocate.state || t('notSpecified')} language={language} /></p>
                                    </div>
                                    {advocate.experience && (
                                        <div className="mt-2 text-sm text-white/80">
                                            <p><TranslatedText text={`${advocate.experience} ${t('yearsOfExperience')}`} language={language} /></p>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-5">
                                    <h4 className="text-lg font-medium text-white">{t('documentToShare')}</h4>
                                    <div className="mt-3 bg-white/10 p-4 rounded-xl border border-white/10">
                                        <p className="text-sm font-medium text-white"><TranslatedText text={document.filename} language={language} /></p>
                                        <p className="text-sm text-white/80">{t('type')}: <TranslatedText text={document.docType} language={language} /></p>
                                        {document.forensicReport && (
                                            <p className="text-sm text-white/80">
                                                {t('forensicScore')}: {document.forensicReport.score}%
                                            </p>
                                        )}
                                        {document.summary && (
                                            <div className="mt-3">
                                                <p className="text-xs font-medium text-white/90">{t('summaryPreview')}:</p>
                                                <p className="text-xs text-white/80 truncate">
                                                    {document.summary.overview || document.summary.fullText || t('summaryNotAvailable')}
                                                </p>
                                            </div>
                                        )}
                                        {document.pictogram && document.pictogram.imageUrl && (
                                            <div className="mt-3">
                                                <p className="text-xs font-medium text-white/90">{t('visualSummary')}:</p>
                                                <p className="text-xs text-white/80">{t('imageGenerated')}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-5">
                                    <h4 className="text-lg font-medium text-white">{t('sharingPermissions')}</h4>
                                    <div className="mt-3 space-y-3">
                                        <div className="flex items-center">
                                            <input
                                                id="summary"
                                                name="summary"
                                                type="checkbox"
                                                checked={permissions.summary}
                                                onChange={() => handlePermissionChange('summary')}
                                                className="h-5 w-5 text-indigo-600 border-white/20 rounded focus:ring-indigo-500 bg-white/10"
                                            />
                                            <label htmlFor="summary" className="ml-3 block text-sm text-white">
                                                {t('documentSummary')}
                                            </label>
                                        </div>
                                        <div className="flex items-center">
                                            <input
                                                id="pictogram"
                                                name="pictogram"
                                                type="checkbox"
                                                checked={permissions.pictogram}
                                                onChange={() => handlePermissionChange('pictogram')}
                                                className="h-5 w-5 text-indigo-600 border-white/20 rounded focus:ring-indigo-500 bg-white/10"
                                            />
                                            <label htmlFor="pictogram" className="ml-3 block text-sm text-white">
                                                {t('pictogramVisualization')}
                                            </label>
                                        </div>
                                        <div className="flex items-center">
                                            <input
                                                id="forensic"
                                                name="forensic"
                                                type="checkbox"
                                                checked={permissions.forensic}
                                                onChange={() => handlePermissionChange('forensic')}
                                                className="h-5 w-5 text-indigo-600 border-white/20 rounded focus:ring-indigo-500 bg-white/10"
                                            />
                                            <label htmlFor="forensic" className="ml-3 block text-sm text-white">
                                                {t('forensicAnalysis')}
                                            </label>
                                        </div>
                                        <div className="flex items-center">
                                            <input
                                                id="raw"
                                                name="raw"
                                                type="checkbox"
                                                checked={permissions.raw}
                                                onChange={() => handlePermissionChange('raw')}
                                                className="h-5 w-5 text-indigo-600 border-white/20 rounded focus:ring-indigo-500 bg-white/10"
                                            />
                                            <label htmlFor="raw" className="ml-3 block text-sm text-white">
                                                {t('rawDocument')}
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {error && (
                                <div className="mt-5 rounded-lg bg-red-500/20 p-4 border border-red-400/30">
                                    <div className="flex">
                                        <div className="flex-shrink-0">
                                            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <div className="ml-3">
                                            <h3 className="text-sm font-medium text-white">
                                                {error}
                                            </h3>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="mt-6 flex gap-3">
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={handleConnect}
                                    className="flex-1 inline-flex justify-center rounded-lg border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:text-sm disabled:opacity-50 transition-colors"
                                >
                                    {loading ? t('sendingRequest') : t('sendRequest')}
                                </button>
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={onClose}
                                    className="flex-1 inline-flex justify-center rounded-lg border border-white/20 shadow-sm px-4 py-2 bg-white/10 text-base font-medium text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:text-sm disabled:opacity-50 transition-colors"
                                >
                                    {t('cancel')}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ConnectWithAdvocate;