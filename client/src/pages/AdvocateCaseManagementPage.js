import React from 'react';
import AdvocateDashboard from '../components/AdvocateDashboard';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const AdvocateCaseManagementPage = () => {
    const navigate = useNavigate();
    const { t, language, changeLanguage } = useLanguage();

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header */}
            <div className="bg-white shadow">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center py-4">
                        <h1 className="text-2xl font-bold text-gray-900">Advocate Case Management</h1>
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
                                onClick={() => navigate('/advocate/dashboard')}
                                className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                            >
                                Dashboard
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <AdvocateDashboard />
            </div>
        </div>
    );
};

export default AdvocateCaseManagementPage;