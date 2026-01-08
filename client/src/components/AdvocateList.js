import React, { useState, useEffect } from 'react';
import { getAdvocates } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const AdvocateList = ({ onAdvocateSelect, selectedAdvocate }) => {
    const { t } = useLanguage();
    const [advocates, setAdvocates] = useState([]);
    const [filteredAdvocates, setFilteredAdvocates] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchType, setSearchType] = useState('all'); // all, name, specialization, city
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchAdvocates();
    }, []);

    useEffect(() => {
        filterAdvocates();
    }, [searchTerm, searchType, advocates]);

    const fetchAdvocates = async () => {
        try {
            setLoading(true);
            setError('');

            const response = await getAdvocates();

            if (response.data && response.data.success && Array.isArray(response.data.advocates)) {
                // Filter only verified advocates and populate profile data
                const verifiedAdvocates = response.data.advocates
                    .filter(advocate => advocate.verified)
                    .map(advocate => ({
                        ...advocate,
                        // Extract profile data from the user object if available
                        specialization: advocate.specialization || t('notSpecified'),
                        city: advocate.city || t('notSpecified'),
                        state: advocate.state || t('notSpecified'),
                        country: advocate.country || t('notSpecified')
                    }));
                setAdvocates(verifiedAdvocates);
                setFilteredAdvocates(verifiedAdvocates);
            } else {
                setAdvocates([]);
                setFilteredAdvocates([]);
            }
        } catch (err) {
            console.error('Error fetching advocates:', err);
            setError(t('failedToLoadAdvocates'));
            setAdvocates([]);
            setFilteredAdvocates([]);
        } finally {
            setLoading(false);
        }
    };

    const filterAdvocates = () => {
        if (!searchTerm) {
            setFilteredAdvocates(advocates);
            return;
        }

        const filtered = advocates.filter(advocate => {
            const term = searchTerm.toLowerCase();

            switch (searchType) {
                case 'name':
                    return advocate.name.toLowerCase().includes(term);
                case 'specialization':
                    return (advocate.specialization || '').toLowerCase().includes(term);
                case 'city':
                    return (advocate.city || '').toLowerCase().includes(term);
                case 'state':
                    return (advocate.state || '').toLowerCase().includes(term);
                default: // all
                    return (
                        advocate.name.toLowerCase().includes(term) ||
                        (advocate.specialization || '').toLowerCase().includes(term) ||
                        (advocate.city || '').toLowerCase().includes(term) ||
                        (advocate.state || '').toLowerCase().includes(term)
                    );
            }
        });
        setFilteredAdvocates(filtered);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="bg-red-500/20 border border-red-400/30 rounded-md p-4">
                    <p className="text-white text-sm">{error}</p>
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

            <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl shadow-xl border border-white/10 overflow-hidden">
                    <div className="px-6 py-5 border-b border-white/10">
                        <h2 className="text-xl font-semibold text-white">{t('availableAdvocates')}</h2>
                        <p className="mt-1 text-sm text-white/80">
                            {filteredAdvocates.length} {filteredAdvocates.length === 1 ? t('advocate') : t('advocates')} {t('found')}
                        </p>
                    </div>

                    {/* Search */}
                    <div className="px-6 py-5">
                        <div className="flex flex-col sm:flex-row sm:space-x-3 space-y-3 sm:space-y-0">
                            <div className="flex-1 relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <svg className="h-5 w-5 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                                <input
                                    type="text"
                                    id="search"
                                    placeholder={t('searchAdvocatesPlaceholder')}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="block w-full pl-10 pr-3 py-2 border border-white/20 rounded-lg leading-5 bg-white/10 text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
                                />
                            </div>
                            <select
                                value={searchType}
                                onChange={(e) => setSearchType(e.target.value)}
                                className="block w-full sm:w-48 pl-3 pr-10 py-2 text-base border border-white/20 rounded-lg bg-white/10 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
                            >
                                <option value="all" className="bg-gray-800">{t('allFields')}</option>
                                <option value="name" className="bg-gray-800">{t('name')}</option>
                                <option value="specialization" className="bg-gray-800">{t('specialization')}</option>
                                <option value="city" className="bg-gray-800">{t('city')}</option>
                                <option value="state" className="bg-gray-800">{t('state')}</option>
                            </select>
                        </div>
                    </div>

                    {/* Advocate List */}
                    <div className="px-6 pb-6">
                        {filteredAdvocates.length === 0 ? (
                            <div className="text-center py-12">
                                <svg className="mx-auto h-12 w-12 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                </svg>
                                <h3 className="mt-2 text-sm font-medium text-white">{t('noAdvocatesFound')}</h3>
                                <p className="mt-1 text-sm text-white/80">
                                    {searchTerm ? t('tryAdjustingSearch') : t('noVerifiedAdvocates')}
                                </p>
                            </div>
                        ) : (
                            <div className="bg-white/5 rounded-lg border border-white/10 overflow-hidden">
                                <ul className="divide-y divide-white/10">
                                    {filteredAdvocates.map((advocate) => (
                                        <li key={advocate._id}>
                                            <div
                                                className={`p-4 hover:bg-white/5 cursor-pointer transition-all duration-200 ${selectedAdvocate && selectedAdvocate._id === advocate._id
                                                    ? 'bg-white/10 border-l-4 border-indigo-500'
                                                    : ''
                                                    }`}
                                                onClick={() => onAdvocateSelect(advocate)}
                                            >
                                                <div className="flex items-center">
                                                    <div className="flex-shrink-0">
                                                        <div className="h-12 w-12 rounded-full bg-indigo-500/20 flex items-center justify-center">
                                                            <span className="text-white font-medium text-lg">
                                                                {advocate.name.charAt(0).toUpperCase()}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="ml-4 flex-1 min-w-0">
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-lg font-medium text-white truncate">
                                                                {advocate.name}
                                                            </p>
                                                            <div className="flex items-center">
                                                                <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                                                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                                </svg>
                                                                <span className="ml-1 text-sm text-white">
                                                                    {advocate.rating || 'N/A'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        <p className="text-sm text-indigo-300 truncate mt-1">
                                                            {advocate.specialization || t('specializationNotSpecified')}
                                                        </p>
                                                        <div className="flex flex-wrap items-center mt-2 text-sm text-white/80">
                                                            <div className="flex items-center mr-4">
                                                                <svg className="flex-shrink-0 mr-1.5 h-4 w-4 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                </svg>
                                                                {advocate.city || t('cityNotSpecified')}
                                                            </div>
                                                            <div className="flex items-center">
                                                                <svg className="flex-shrink-0 mr-1.5 h-4 w-4 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                </svg>
                                                                {advocate.state || t('stateNotSpecified')}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdvocateList;