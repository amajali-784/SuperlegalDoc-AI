import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import RobotAssistant from '../components/RobotAssistant';
import ManualDashboard from '../components/ManualDashboard';
import VoiceControls from '../components/VoiceControls';

const DashboardPage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage, mode, changeMode } = useLanguage();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
          return;
        }

        const res = await getCurrentUser();
        setUser(res.data);
        // Sync language from user profile if available
        if (res.data.languagePref && res.data.languagePref !== language) {
          changeLanguage(res.data.languagePref);
        }
      } catch (err) {
        console.error('Failed to fetch user:', err);
        // Check if it's a token expiration error
        if (err.response && err.response.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const handleIntentDetected = (intent) => {
    console.log('Intent detected:', intent);
    // Handle the intent here
  };

  const handleAction = (action) => {
    console.log('Action triggered:', action);
    // Handle the action here
  };

  const handleLanguageChange = (newLanguage) => {
    changeLanguage(newLanguage);
    // In a real app, you would update the user's language preference in the database
  };

  const handleModeChange = (newMode) => {
    changeMode(newMode);
  };

  const handleToggleListening = (isListening) => {
    console.log('Listening state:', isListening);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-cyan-50 to-purple-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // If user is not set due to auth error, redirect to login
  if (!user) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Animated gradient background */}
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
      <header className="bg-white/10 backdrop-blur-sm shadow-lg border-b border-white/20">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center space-x-3">
            <div className="bg-white/10 text-white p-2 rounded-lg shadow backdrop-blur-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{typeof t('userDashboard') === 'string' ? t('userDashboard') : 'User Dashboard'}</h1>
              <p className="text-sm text-white/80">Welcome back, {user.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2">
              <label className="text-sm font-medium text-white/90">{t('selectLanguage')}</label>
              <select
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="rounded-md border px-2 py-1 bg-white/10 text-sm text-white border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30"
              >
                <option value="english" className="text-gray-900">English</option>
                <option value="kannada" className="text-gray-900">ಕನ್ನಡ</option>
                <option value="hindi" className="text-gray-900">हिंदी</option>
              </select>
            </div>

            {/* Mode Toggle */}
            <button
              onClick={() => handleModeChange(mode === 'automatic' ? 'manual' : 'automatic')}
              className="px-4 py-2 rounded-md border border-white/20 text-white bg-white/10 hover:bg-white/20 backdrop-blur-sm transition duration-200 flex items-center"
            >
              <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {mode === 'automatic' ? (typeof t('manualMode') === 'string' ? t('manualMode') : 'Manual Mode') : (typeof t('automaticMode') === 'string' ? t('automaticMode') : 'Automatic Mode')}
            </button>

            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-md border border-white/20 text-white bg-white/10 hover:bg-white/20 backdrop-blur-sm transition duration-200 flex items-center"
            >
              <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              {typeof t('logout') === 'string' ? t('logout') : 'Logout'}
            </button>
          </div>
        </div>
      </header>

      <main>
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            {/* Voice Controls */}
            <VoiceControls
              language={language}
              onLanguageChange={handleLanguageChange}
              mode={mode}
              onModeChange={handleModeChange}
              onToggleListening={handleToggleListening}
            />

            {/* Robot Assistant or Manual Dashboard */}
            {mode === 'automatic' ? (
              <RobotAssistant
                user={user}
                mode={mode}
                onIntentDetected={handleIntentDetected}
              />
            ) : (
              <ManualDashboard
                onAction={handleAction}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardPage;