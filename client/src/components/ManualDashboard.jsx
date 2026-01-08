import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const ManualDashboard = ({ onAction }) => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();

  const handleAction = (action) => {
    onAction(action);

    // Navigate to appropriate page based on action
    switch (action) {
      case 'summarize':
        navigate('/upload');
        break;
      case 'history':
        navigate('/history');
        break;
      case 'forensic-auth':
        navigate('/forensic');
        break;
      case 'connect-advocate':
        navigate('/advocates');
        break;
      case 'case-status':
        navigate('/case-status');
        break;
      case 'ai-assistance':
        navigate('/assistant');
        break;
      case 'profile':
        navigate('/profile');
        break;
      default:
        break;
    }
  };

  const actions = [
    { id: 'summarize', labelKey: 'summarizeDocument', icon: '📝', color: 'bg-blue-500' },
    { id: 'history', labelKey: 'documentHistory', icon: '📚', color: 'bg-green-500' },
    { id: 'forensic-auth', labelKey: 'forensicCheck', icon: '🔍', color: 'bg-purple-500' },
    { id: 'connect-advocate', labelKey: 'connectAdvocate', icon: '👨‍💼', color: 'bg-yellow-500' },
    { id: 'case-status', labelKey: 'caseStatus', icon: '📊', color: 'bg-red-500' },
    { id: 'ai-assistance', labelKey: 'aiAssistance', icon: '🤖', color: 'bg-indigo-500' },
    { id: 'profile', labelKey: 'profile', icon: '👤', color: 'bg-pink-500' },
  ];

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      {/* Language Selector */}
      <div className="flex justify-end mb-4">
        <select
          value={language}
          onChange={(e) => changeLanguage(e.target.value)}
          className="block pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
        >
          <option value="english">English</option>
          <option value="kannada">ಕನ್ನಡ</option>
          <option value="hindi">हिंदी</option>
        </select>
      </div>
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">{t('manualDashboardTitle')}</h2>
        <p className="text-gray-600">{t('selectAction')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {actions.map((action) => (
          <button
            key={action.id}
            onClick={() => handleAction(action.id)}
            className="flex flex-col items-center justify-center p-6 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            <div className={`w-16 h-16 ${action.color} rounded-full flex items-center justify-center text-2xl mb-3`}>
              {action.icon}
            </div>
            <span className="text-lg font-medium text-gray-800">{t(action.labelKey)}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default ManualDashboard;