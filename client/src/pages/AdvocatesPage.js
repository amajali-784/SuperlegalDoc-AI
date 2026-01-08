import React, { useState, useEffect, memo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getAdvocates, getUserDocuments, getDocumentById } from '../utils/api';
import ConnectWithAdvocate from '../components/ConnectWithAdvocate';
import { useLanguage } from '../context/LanguageContext';
import useTranslateText from '../hooks/useTranslateText';

const AdvocatesPage = () => {
    const location = useLocation();
    
    const TranslatedText = memo(({ text, language }) => {
        const translated = useTranslateText(text, language);
        return <>{translated}</>;
    });
    const navigate = useNavigate();
    const { t, language, changeLanguage } = useLanguage();
    const [advocates, setAdvocates] = useState([]);
    const [filteredAdvocates, setFilteredAdvocates] = useState([]);
    const [documents, setDocuments] = useState([]);
    const [selectedAdvocate, setSelectedAdvocate] = useState(null);
    const [selectedDocument, setSelectedDocument] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchCity, setSearchCity] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                setError('');

                // Parse document ID from query parameter
                const queryParams = new URLSearchParams(location.search);
                const documentId = queryParams.get('documentId');
                console.log('Parsed documentId from URL:', documentId);

                let documentsData = [];

                // Fetch advocates
                try {
                    // Use the regular advocates endpoint instead of admin endpoint
                    const advocatesResponse = await getAdvocates();
                    console.log('Advocates response:', advocatesResponse);

                    // Handle advocate response format - ensure we always have an array
                    let advocatesData = [];
                    if (advocatesResponse && advocatesResponse.data) {
                        console.log('Raw advocates response data:', advocatesResponse.data);
                        if (advocatesResponse.data.success) {
                            advocatesData = Array.isArray(advocatesResponse.data.advocates) ? advocatesResponse.data.advocates : [];
                        } else if (Array.isArray(advocatesResponse.data)) {
                            advocatesData = advocatesResponse.data;
                        } else if (typeof advocatesResponse.data === 'object') {
                            // Handle object response
                            if (Array.isArray(advocatesResponse.data.advocates)) {
                                advocatesData = advocatesResponse.data.advocates;
                            } else {
                                // If it's a single advocate object, put it in an array
                                advocatesData = [advocatesResponse.data];
                            }
                        }
                    }

                    console.log('Processed advocates data:', advocatesData);
                    // Log the first advocate to see its structure
                    if (advocatesData.length > 0) {
                        console.log('First advocate data:', advocatesData[0]);
                        // Log specific fields to see what's available
                        const firstAdvocate = advocatesData[0];
                        console.log('First advocate name:', firstAdvocate.name);
                        console.log('First advocate specialization:', firstAdvocate.specialization);
                        console.log('First advocate speciality:', firstAdvocate.speciality);
                        console.log('First advocate expertise:', firstAdvocate.expertise);
                        console.log('First advocate practiceArea:', firstAdvocate.practiceArea);
                        console.log('First advocate areaOfExpertise:', firstAdvocate.areaOfExpertise);
                        console.log('First advocate practice_area:', firstAdvocate.practice_area);
                        console.log('All first advocate properties:', Object.keys(firstAdvocate));
                    } else {
                        console.log('No advocates found in response');
                    }
                    setAdvocates(Array.isArray(advocatesData) ? advocatesData : []);
                    setFilteredAdvocates(Array.isArray(advocatesData) ? advocatesData : []);
                } catch (advocateError) {
                    console.error('Error fetching advocates:', advocateError);
                    setError('Failed to load advocates: ' + advocateError.message);
                }

                // Fetch documents
                try {
                    const documentsResponse = await getUserDocuments();
                    console.log('Documents response:', documentsResponse);

                    // Handle document response format
                    if (documentsResponse.data.success) {
                        documentsData = documentsResponse.data.documents || [];
                    } else if (Array.isArray(documentsResponse.data)) {
                        documentsData = documentsResponse.data || [];
                    }

                    setDocuments(documentsData);
                } catch (documentError) {
                    console.error('Error fetching documents:', documentError);
                    setError('Failed to load documents: ' + documentError.message);
                }

                // If a document ID was provided, pre-select that document
                if (documentId && documentsData.length > 0) {
                    console.log('Looking for document with ID:', documentId);
                    console.log('Available documents:', documentsData);
                    const documentToSelect = documentsData.find(doc => doc._id === documentId);
                    console.log('Found document:', documentToSelect);
                    if (documentToSelect) {
                        setSelectedDocument(documentToSelect);
                    } else {
                        // Try to find document with loose matching
                        const looseMatch = documentsData.find(doc => doc._id == documentId);
                        if (looseMatch) {
                            console.log('Found document with loose matching:', looseMatch);
                            setSelectedDocument(looseMatch);
                        }
                    }
                }
            } catch (err) {
                console.error('Error fetching data:', err);
                setError('Failed to load advocates and documents: ' + err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [location.search]);

    // Filter advocates by city
    useEffect(() => {
        if (searchCity.trim() === '') {
            setFilteredAdvocates(advocates);
        } else {
            const filtered = advocates.filter(advocate =>
                advocate.city && advocate.city.toLowerCase().includes(searchCity.toLowerCase())
            );
            setFilteredAdvocates(filtered);
        }
    }, [searchCity, advocates]);

    const handleConnectClick = (advocate, document) => {
        setSelectedAdvocate(advocate);
        setSelectedDocument(document);
    };

    const handleCloseConnect = () => {
        setSelectedAdvocate(null);
        setSelectedDocument(null);
    };

    const handleConnectionSuccess = (caseData) => {
        // Handle successful connection if needed
        console.log('Successfully connected with advocate:', caseData);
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

                <div className="min-h-screen flex items-center justify-center">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                        <p className="mt-4 text-white">{t ? t('loadingAdvocatesAndDocuments') : 'Loading advocates and documents...'}</p>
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

                <div className="min-h-screen flex items-center justify-center">
                    <div className="text-center bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 p-8 max-w-md mx-4">
                        <div className="text-red-400 font-medium text-lg mb-4">{t ? t('error') : 'Error'}</div>
                        <div className="text-white mb-6">{error}</div>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            {t ? t('retry') : 'Retry'}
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
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                            </div>
                            <h1 className="text-2xl font-bold text-white">{t('connectWithLegalAdvocates')}</h1>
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
                    <div className="p-6">
                        <div className="text-center mb-8">
                            <h1 className="text-2xl font-bold text-white">{t('connectWithLegalAdvocates')}</h1>
                            <p className="mt-2 text-white/80">
                                {t('selectAnAdvocateAndADocument')}
                            </p>
                        </div>

                        {/* Search by City */}
                        <div className="mb-6">
                            <div className="max-w-md mx-auto">
                                <div className="relative rounded-md shadow-sm">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <svg className="h-5 w-5 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                    </div>
                                    <input
                                        type="text"
                                        value={searchCity}
                                        onChange={(e) => setSearchCity(e.target.value)}
                                        placeholder={t('searchAdvocatesByCity')}
                                        className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-10 py-2 sm:text-sm border border-white/20 rounded-md bg-white/10 text-white backdrop-blur-sm"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Advocates Section */}
                            <div className="bg-white/5 rounded-lg shadow-lg overflow-hidden border border-white/10 backdrop-blur-sm">
                                <div className="px-6 py-4 border-b border-white/10">
                                    <h2 className="text-xl font-semibold text-white">{t('availableAdvocates')}</h2>
                                    <p className="text-sm text-white/70 mt-1">
                                        {filteredAdvocates.length} {filteredAdvocates.length === 1 ? t('advocate') : t('advocates')} {t('found')}
                                        {searchCity && ` in ${searchCity}`}
                                    </p>
                                </div>
                                <div className="p-4 max-h-96 overflow-y-auto">
                                    {Array.isArray(filteredAdvocates) && filteredAdvocates.length === 0 ? (
                                        <div className="text-center py-8">
                                            <p className="text-white/70">
                                                {searchCity ? `${t('noAdvocatesFoundIn')} ${searchCity}.` : t('noAdvocatesAvailable')}
                                            </p>
                                        </div>
                                    ) : Array.isArray(filteredAdvocates) ? (
                                        <div className="space-y-3">
                                            {filteredAdvocates.map((advocate) => (
                                                <div
                                                    key={advocate._id}
                                                    className={`p-4 rounded-lg cursor-pointer transition-all duration-200 ${selectedAdvocate && selectedAdvocate._id === advocate._id ? 'bg-indigo-500/20 border-2 border-indigo-400/30' : 'bg-white/5 hover:bg-white/10 border border-white/10'}`}
                                                    onClick={() => setSelectedAdvocate(advocate)}
                                                >
                                                    <div className="flex items-center">
                                                        <div className="flex-shrink-0">
                                                            <div className="h-12 w-12 rounded-full bg-indigo-500/20 flex items-center justify-center">
                                                                <span className="text-indigo-200 font-medium text-lg">
                                                                    {advocate.name.charAt(0).toUpperCase()}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <div className="ml-4">
                                                            <h3 className="text-lg font-medium text-white"><TranslatedText text={advocate.name} language={language} /></h3>
                                                            <p className="text-sm font-medium text-indigo-300">
                                                                {/* Check for different possible field names for specialization */}
                                                                <TranslatedText text={advocate.specialization ||
                                                                    advocate.speciality ||
                                                                    advocate.expertise ||
                                                                    advocate.practiceArea ||
                                                                    advocate.areaOfExpertise ||
                                                                    advocate.practice_area ||
                                                                    t('specializationNotSpecified')} language={language} />
                                                            </p>

                                                            <div className="flex items-center mt-1">
                                                                <svg className="h-4 w-4 text-white/60 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                </svg>
                                                                <p className="text-xs text-white/60">
                                                                    <TranslatedText text={advocate.city || t('locationNotSpecified')} language={language} />
                                                                </p>
                                                            </div>
                                                            {advocate.experience && (
                                                                <p className="text-xs text-white/70 mt-1">
                                                                    <TranslatedText text={`${advocate.experience} ${t('yearsOfExperience')}`} language={language} />
                                                                </p>
                                                            )}
                                                            {/* Display all advocate properties for debugging in development mode */}
                                                            {process.env.NODE_ENV === 'development' && (
                                                                <div className="mt-1 text-xs text-white/50">
                                                                    <p>All properties: {Object.keys(advocate).join(', ')}</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8">
                                            <p className="text-white/70">{t('errorLoadingAdvocatesData')}</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Documents Section */}
                            <div className="bg-white/5 rounded-lg shadow-lg overflow-hidden border border-white/10 backdrop-blur-sm">
                                <div className="px-6 py-4 border-b border-white/10">
                                    <h2 className="text-xl font-semibold text-white">{t('yourDocuments')}</h2>
                                </div>
                                <div className="p-4 max-h-96 overflow-y-auto">
                                    {Array.isArray(documents) && documents.length === 0 ? (
                                        <div className="text-center py-8">
                                            <p className="text-white/70">{t('noDocumentsAvailable')}</p>
                                        </div>
                                    ) : Array.isArray(documents) ? (
                                        <div className="space-y-3">
                                            {documents.map((doc) => (
                                                <div
                                                    key={doc._id}
                                                    className={`p-3 rounded-lg cursor-pointer transition-all duration-200 ${selectedDocument && selectedDocument._id === doc._id ? 'bg-blue-500/20 border-2 border-blue-400/30' : 'bg-white/5 hover:bg-white/10 border border-white/10'}`}
                                                    onClick={() => setSelectedDocument(doc)}
                                                >
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <h3 className="text-md font-medium text-white truncate"><TranslatedText text={doc.filename} language={language} /></h3>
                                                            <p className="text-sm text-white/70"><TranslatedText text={doc.docType} language={language} /></p>
                                                        </div>
                                                        {doc.forensicReport && (
                                                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${doc.forensicReport.score >= 80 ? 'bg-green-500/30 text-green-200 border border-green-400/30' : doc.forensicReport.score >= 60 ? 'bg-yellow-500/30 text-yellow-200 border border-yellow-400/30' : 'bg-red-500/30 text-red-200 border border-red-400/30'}`}>
                                                                {doc.forensicReport.score}%
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="mt-2 flex flex-wrap gap-2">
                                                        {doc.summary && (
                                                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-500/30 text-blue-200 border border-blue-400/30">
                                                                {t('summary')}
                                                            </span>
                                                        )}
                                                        {doc.pictogram && doc.pictogram.imageUrl && (
                                                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-500/30 text-purple-200 border border-purple-400/30">
                                                                {t('pictogram')}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8">
                                            <p className="text-white/70">{t('errorLoadingDocumentsData')}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Action Button */}
                        <div className="mt-8 text-center">
                            <button
                                disabled={!selectedAdvocate || !selectedDocument}
                                onClick={() => handleConnectClick(selectedAdvocate, selectedDocument)}
                                className={`px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white transition-colors ${selectedAdvocate && selectedDocument ? 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500' : 'bg-gray-400 cursor-not-allowed'}`}
                            >
                                {t('connectWithSelectedAdvocate')}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Connect With Advocate Modal */}
            {selectedAdvocate && selectedDocument && (
                <ConnectWithAdvocate
                    advocate={selectedAdvocate}
                    document={selectedDocument}
                    onClose={handleCloseConnect}
                    onConnectionSuccess={handleConnectionSuccess}
                />
            )}
        </div>
    );
};

export default AdvocatesPage;