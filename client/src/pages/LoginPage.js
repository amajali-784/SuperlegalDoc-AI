import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const LoginPage = ({ advocate }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, language, changeLanguage } = useLanguage();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: advocate ? 'advocate' : 'user'
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Set role from query parameter if present
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const roleParam = searchParams.get('role');
    if (roleParam) {
      setFormData(prev => ({ ...prev, role: roleParam }));
    } else if (advocate) {
      setFormData(prev => ({ ...prev, role: 'advocate' }));
    }
  }, [location.search, advocate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });

    // Clear error when user starts typing
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: ''
      });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = t('emailRequired');
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = t('emailInvalid');
    }

    if (!formData.password) {
      newErrors.password = t('passwordRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const { login: authLogin } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setMessage('');

    try {
      const response = await authLogin({
        email: formData.email,
        password: formData.password
      });

      if (response.user) {
        // Redirect based on role
        if (response.user.role === 'user') {
          navigate('/dashboard');
        } else if (response.user.role === 'advocate') {
          navigate('/advocate/dashboard');
        } else if (response.user.role === 'admin') {
          navigate('/admin');
        } else {
          navigate('/'); // Default redirect for other roles
        }
      }
    } catch (err) {
      if (err.response && err.response.data) {
        setMessage(err.response.data.msg || t('loginFailed'));
      } else {
        setMessage(t('loginFailedTryAgain'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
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

      <div className="max-w-md w-full space-y-8 p-8 bg-white/10 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20">
        {/* Logo and Header */}
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center bg-white/10 p-3 rounded-xl shadow backdrop-blur-sm w-16 h-16">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="mt-4 text-3xl font-extrabold text-white drop-shadow-lg">
            {advocate ? t('advocateSignIn') : t('signIn')}
          </h2>
          <p className="mt-2 text-sm text-white/80">
            {t('signInSubtitle')}
          </p>
        </div>

        {/* Language Selector */}
        <div className="flex justify-end">
          <select
            value={language}
            onChange={(e) => changeLanguage(e.target.value)}
            className="block pl-3 pr-10 py-2 text-base border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm rounded-md bg-white/10 text-white backdrop-blur-sm"
          >
            <option value="english" className="text-gray-900">English</option>
            <option value="kannada" className="text-gray-900">ಕನ್ನಡ</option>
            <option value="hindi" className="text-gray-900">हिंदी</option>
          </select>
        </div>

        {message && (
          <div className="rounded-md bg-red-500/20 p-4 border border-red-300/30 backdrop-blur-sm">
            <div className="flex items-center">
              <svg className="h-5 w-5 text-red-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="ml-3 text-sm text-red-100">
                {message}
              </div>
            </div>
          </div>
        )}

        <form className="mt-8 space-y-6 bg-white/10 p-6 rounded-xl shadow-lg border border-white/20 backdrop-blur-sm" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-y-4">
            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-white mb-1">
                {t('email')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className={`pl-10 block w-full px-4 py-3 border ${errors.email ? 'border-red-300' : 'border-white/20'} rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm transition duration-200 bg-white/10 text-white placeholder-white/60`}
                  placeholder={t('emailPlaceholder')}
                />
              </div>
              {errors.email && <p className="mt-1 text-sm text-red-200 flex items-center">
                <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {errors.email}
              </p>}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-white mb-1">
                {t('password')}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className={`pl-10 block w-full px-4 py-3 border ${errors.password ? 'border-red-300' : 'border-white/20'} rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm transition duration-200 bg-white/10 text-white placeholder-white/60`}
                  placeholder={t('passwordPlaceholder')}
                />
              </div>
              {errors.password && <p className="mt-1 text-sm text-red-200 flex items-center">
                <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {errors.password}
              </p>}
            </div>

            {/* Role (optional) */}
            <div>
              <label htmlFor="role" className="block text-sm font-medium text-white mb-1">
                {t('role')} ({t('optional')})
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-white/70" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="pl-10 block w-full pl-3 pr-10 py-3 text-base border border-white/20 focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-white/30 sm:text-sm rounded-lg bg-white/10 text-white backdrop-blur-sm"
                >
                  <option value="user" className="text-gray-900">{t('user')}</option>
                  <option value="advocate" className="text-gray-900">{t('advocate')}</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm">
              <Link to="/register" className="font-medium text-white hover:text-white/80 transition duration-200 flex items-center">
                <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                {t('dontHaveAccount')}
              </Link>
            </div>

            <div className="text-sm">
              <Link to="/forgot-password" className="font-medium text-white hover:text-white/80 transition duration-200 flex items-center">
                <svg className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                {t('forgotPassword')}
              </Link>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition duration-200 shadow-lg hover:shadow-xl"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t('signingIn')}
                </>
              ) : (
                <>
                  <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                  </svg>
                  {t('signIn')}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;