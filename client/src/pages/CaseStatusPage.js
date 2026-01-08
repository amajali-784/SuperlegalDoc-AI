import React from 'react';
import CaseStatus from '../components/CaseStatus';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const CaseStatusPage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-indigo-900 to-purple-900">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-4 gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">{t('caseStatus')}</h1>
              <p className="text-white/80 text-sm mt-1">{t('trackYourLegalCases')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {/* Language Selector */}
              <select
                value={language}
                onChange={(e) => changeLanguage(e.target.value)}
                className="block pl-3 pr-10 py-2 text-base bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm"
              >
                <option value="english" className="bg-gray-800">English</option>
                <option value="kannada" className="bg-gray-800">ಕನ್ನಡ</option>
                <option value="hindi" className="bg-gray-800">हिंदी</option>
              </select>

              <button
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center px-4 py-2 border border-white/20 text-sm font-medium rounded-lg text-white bg-white/10 hover:bg-white/20 transition-colors"
              >
                <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                {typeof t('backToDashboard') === 'string' ? t('backToDashboard') : 'Back to Dashboard'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <CaseStatus />
      </div>
    </div>
  );
};

export default CaseStatusPage;