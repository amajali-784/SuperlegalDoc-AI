import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { forgotPassword, resetPassword } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();

  const [step, setStep] = useState(1); // 1: Enter email/phone, 2: Enter name, 3: Enter new password
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    name: '',
    newPassword: '',
    confirmPassword: '',
    userId: ''
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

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

  const validateStep1 = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = t('emailRequired');
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = t('emailInvalid');
    }

    if (!formData.phone.trim()) {
      newErrors.phone = t('phoneRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = t('nameRequired');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep3 = () => {
    const newErrors = {};

    if (!formData.newPassword) {
      newErrors.newPassword = t('passwordRequired');
    } else if (formData.newPassword.length < 6) {
      newErrors.newPassword = t('passwordMinLength');
    }

    if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = t('passwordsDoNotMatch');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleStep1Submit = async (e) => {
    e.preventDefault();

    if (!validateStep1()) return;

    setLoading(true);
    setMessage('');

    try {
      const res = await forgotPassword({
        email: formData.email,
        phone: formData.phone
      });

      if (res.data.success) {
        setFormData({
          ...formData,
          userId: res.data.userId
        });
        setStep(2);
      }
    } catch (err) {
      if (err.response && err.response.data) {
        setMessage(err.response.data.msg || t('verificationFailed'));
      } else {
        setMessage(t('verificationFailedTryAgain'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStep2Submit = async (e) => {
    e.preventDefault();

    if (!validateStep2()) return;

    setStep(3);
  };

  const handleStep3Submit = async (e) => {
    e.preventDefault();

    if (!validateStep3()) return;

    setLoading(true);
    setMessage('');

    try {
      const res = await resetPassword({
        userId: formData.userId,
        name: formData.name,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmPassword
      });

      if (res.data.success) {
        setMessage(t('passwordResetSuccessful'));
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } catch (err) {
      if (err.response && err.response.data) {
        setMessage(err.response.data.msg || t('passwordResetFailed'));
      } else {
        setMessage(t('passwordResetFailedTryAgain'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-cyan-500 to-purple-600 py-12 px-4 sm:px-6 lg:px-8">
      {/* Animated background elements */}
      <style>{`
        .floaty { position:absolute; border-radius:50%; filter:blur(40px); opacity:0.3; animation: floaty 8s ease-in-out infinite; }
        .floaty.slow { animation-duration:14s; }
        @keyframes floaty { 0%{transform:translateY(0) translateX(0) scale(1)}50%{transform:translateY(-30px) translateX(20px) scale(1.05)}100%{transform:translateY(0) translateX(0) scale(1)} }
      `}</style>
      <div className="floaty slow" style={{ width: 360, height: 360, background: 'rgba(255,255,255,0.18)', top: -80, left: -80 }} />
      <div className="floaty" style={{ width: 240, height: 240, background: 'rgba(255,255,255,0.14)', bottom: -40, right: -40 }} />
      <div className="floaty" style={{ width: 160, height: 160, background: 'rgba(255,255,255,0.12)', top: 120, right: 40 }} />

      <div className="max-w-md w-full space-y-8">
        {/* Language Selector */}
        <div className="flex justify-end">
          <select
            value={language}
            onChange={(e) => changeLanguage(e.target.value)}
            className="block pl-3 pr-10 py-2 text-base border border-white/20 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md bg-white/10 text-white backdrop-blur-sm"
          >
            <option value="english" className="text-gray-900">English</option>
            <option value="kannada" className="text-gray-900">ಕನ್ನಡ</option>
            <option value="hindi" className="text-gray-900">हिंदी</option>
          </select>
        </div>

        <div>
          <div className="flex justify-center mb-6">
            <div className="bg-white/10 p-3 rounded-xl backdrop-blur-sm border border-white/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
              </svg>
            </div>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-white drop-shadow-lg">
            {step === 1 && t('forgotPassword')}
            {step === 2 && t('verifyIdentity')}
            {step === 3 && t('resetPassword')}
          </h2>
          <p className="mt-2 text-center text-sm text-white/80">
            {step === 1 && 'Enter your email and phone number to reset your password'}
            {step === 2 && 'Verify your identity by entering your name'}
            {step === 3 && 'Create a new password for your account'}
          </p>
        </div>

        {message && (
          <div className={`rounded-md p-4 backdrop-blur-sm border ${message.includes('successful') ? 'bg-green-500/20 text-white border-white/10' : 'bg-red-500/20 text-white border-white/10'}`}>
            {message}
          </div>
        )}

        {step === 1 && (
          <form className="mt-8 space-y-6 bg-white/10 backdrop-blur-sm shadow-xl rounded-lg p-8 border border-white/20" onSubmit={handleStep1Submit}>
            <div className="rounded-md shadow-sm -space-y-px">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-white/90">
                  {typeof t('emailAddress') === 'string' ? t('emailAddress') : 'Email address'}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className={`appearance-none rounded-none relative block w-full px-4 py-3 border rounded-t-lg ${errors.email ? 'border-red-300' : 'border-white/20'} placeholder-white/60 text-white backdrop-blur-sm bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:border-white focus:z-10 sm:text-sm`}
                  placeholder="you@example.com"
                />
                {errors.email && <p className="mt-1 text-sm text-red-200">{errors.email}</p>}
              </div>
              <div>
                <label htmlFor="phone" className="block text-sm font-medium text-white/90">
                  {typeof t('phoneNumber') === 'string' ? t('phoneNumber') : 'Phone number'}
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  className={`appearance-none rounded-none relative block w-full px-4 py-3 border rounded-b-lg ${errors.phone ? 'border-red-300' : 'border-white/20'} placeholder-white/60 text-white backdrop-blur-sm bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:border-white focus:z-10 sm:text-sm`}
                  placeholder="+91XXXXXXXXXX"
                />
                {errors.phone && <p className="mt-1 text-sm text-red-200">{errors.phone}</p>}
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-white hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-all duration-200 disabled:opacity-50 shadow-lg"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-indigo-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {typeof t('verifying') === 'string' ? t('verifying') : 'Verifying...'}
                  </>
                ) : (typeof t('verify') === 'string' ? t('verify') : 'Verify')}
              </button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form className="mt-8 space-y-6 bg-white/10 backdrop-blur-sm shadow-xl rounded-lg p-8 border border-white/20" onSubmit={handleStep2Submit}>
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-white/90">
                {typeof t('verifyIdentity') === 'string' ? t('verifyIdentity') : 'Verify Your Identity'}
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={formData.name}
                onChange={handleChange}
                className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.name ? 'border-red-300' : 'border-white/20'}`}
                placeholder="Enter your full name"
              />
              {errors.name && <p className="mt-1 text-sm text-red-200">{errors.name}</p>}
            </div>

            <div className="flex space-x-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 py-3 px-4 border border-white/20 text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-all duration-200 backdrop-blur-sm"
              >
                {typeof t('back') === 'string' ? t('back') : 'Back'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-4 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-white hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-all duration-200 disabled:opacity-50 shadow-lg"
              >
                {typeof t('continue') === 'string' ? t('continue') : 'Continue'}
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form className="mt-8 space-y-6 bg-white/10 backdrop-blur-sm shadow-xl rounded-lg p-8 border border-white/20" onSubmit={handleStep3Submit}>
            <div className="rounded-md shadow-sm -space-y-px">
              <div>
                <label htmlFor="newPassword" className="block text-sm font-medium text-white/90">
                  {typeof t('newPassword') === 'string' ? t('newPassword') : 'New Password'}
                </label>
                <input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  required
                  value={formData.newPassword}
                  onChange={handleChange}
                  className={`appearance-none rounded-none relative block w-full px-4 py-3 border rounded-t-lg ${errors.newPassword ? 'border-red-300' : 'border-white/20'} placeholder-white/60 text-white backdrop-blur-sm bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:border-white focus:z-10 sm:text-sm`}
                  placeholder="••••••••"
                />
                {errors.newPassword && <p className="mt-1 text-sm text-red-200">{errors.newPassword}</p>}
              </div>
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-white/90">
                  {typeof t('confirmPassword') === 'string' ? t('confirmPassword') : 'Confirm Password'}
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  required
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={`appearance-none rounded-none relative block w-full px-4 py-3 border rounded-b-lg ${errors.confirmPassword ? 'border-red-300' : 'border-white/20'} placeholder-white/60 text-white backdrop-blur-sm bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:border-white focus:z-10 sm:text-sm`}
                  placeholder="••••••••"
                />
                {errors.confirmPassword && <p className="mt-1 text-sm text-red-200">{errors.confirmPassword}</p>}
              </div>
            </div>

            <div className="flex space-x-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex-1 py-3 px-4 border border-white/20 text-sm font-medium rounded-md text-white bg-white/10 hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-all duration-200 backdrop-blur-sm"
              >
                {typeof t('back') === 'string' ? t('back') : 'Back'}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-4 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-white hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-white transition-all duration-200 disabled:opacity-50 shadow-lg"
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-indigo-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {typeof t('resetting') === 'string' ? t('resetting') : 'Resetting...'}
                  </>
                ) : (typeof t('resetPassword') === 'string' ? t('resetPassword') : 'Reset Password')}
              </button>
            </div>
          </form>
        )}

        <div className="text-center">
          <Link to="/login" className="font-medium text-white/80 hover:text-white transition-colors duration-200">
            {typeof t('backToLogin') === 'string' ? t('backToLogin') : 'Back to login'}
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;