import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminLogin } from '../utils/api';
import { useLanguage } from '../context/LanguageContext';

const AdminLoginPage = () => {
  const navigate = useNavigate();
  const { t, language, changeLanguage } = useLanguage();
  const [formData, setFormData] = useState({
    username: '',
    password: ''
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

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage('');

    try {
      const response = await adminLogin(formData);

      if (response.data.success) {
        // Store admin token
        localStorage.setItem('adminToken', response.data.token);
        localStorage.setItem('adminId', response.data.admin.id);

        // Redirect to admin dashboard
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      if (err.response && err.response.data) {
        setMessage(err.response.data.msg || 'Login failed');
      } else {
        setMessage('Login failed. Please try again.');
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
            className="block pl-3 pr-10 py-2 text-base border border-white/20 focus:outline-none focus:ring-2 focus:ring-white focus:border-white sm:text-sm rounded-md bg-white/10 text-white backdrop-blur-sm"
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-white drop-shadow-lg">
            Admin Login
          </h2>
          <p className="mt-2 text-center text-sm text-white/80">
            Secure access to admin dashboard
          </p>
        </div>

        {message && (
          <div className={`rounded-md p-4 backdrop-blur-sm border ${message.includes('successfully') ? 'bg-green-500/20 text-white border-white/10' : 'bg-red-500/20 text-white border-white/10'}`}>
            {message}
          </div>
        )}

        <form className="mt-8 space-y-6 bg-white/10 backdrop-blur-sm shadow-xl rounded-lg p-8 border border-white/20" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 gap-y-6 gap-x-4">
            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-white/90">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={formData.username}
                onChange={handleChange}
                className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.username ? 'border-red-300' : 'border-white/20'}`}
                placeholder="Enter your username"
              />
              {errors.username && <p className="mt-1 text-sm text-red-200">{errors.username}</p>}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-white/90">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleChange}
                className={`mt-1 block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-white focus:border-white backdrop-blur-sm bg-white/10 text-white placeholder-white/60 ${errors.password ? 'border-red-300' : 'border-white/20'}`}
                placeholder="Enter your password"
              />
              {errors.password && <p className="mt-1 text-sm text-red-200">{errors.password}</p>}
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
                  Logging in...
                </>
              ) : 'Login'}
            </button>
          </div>
        </form>

        <div className="text-center">
          <a href="/login" className="font-medium text-white/80 hover:text-white transition-colors duration-200">
            Back to User Login
          </a>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;