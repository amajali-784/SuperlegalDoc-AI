import React from 'react';
import LandingPage from './pages/IndexPage';
import Dashboard from './pages/DashboardPage';
import UploadPage from './pages/UploadPage';
import DocumentProcessingPage from './pages/DocumentProcessingPage';
import DocumentDetail from './pages/DocumentDetailPage';
import HistoryPage from './pages/HistoryPage';
import ForensicAuthPage from './pages/ForensicAuthPage';
import ConnectAdvocatePage from './pages/ConnectAdvocatePage';
import CaseStatusPage from './pages/CaseStatusPage';
import AIAssistantPage from './pages/AIAssistancePage';
import ProfilePage from './pages/ProfilePage';
import AdvocateDashboard from './pages/AdvocateDashboardPage';
import AdvocateCasesDashboard from './components/AdvocateDashboard';
import CaseManagementPage from './pages/CaseManagementPage';
import DocumentReviewPage from './pages/DocumentReviewPage';
import ClientChatPage from './pages/ClientChatPage';
import AdminPanel from './pages/AdminPanelPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AuthPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/login/advocate" element={<AuthPage advocate={true} />} />


            <Route path="/register" element={<RegisterPage />} />

            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* User Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute allowedRoles={['user']}>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/upload" element={
              <ProtectedRoute allowedRoles={['user']}>
                <DocumentProcessingPage />
              </ProtectedRoute>
            } />
            <Route path="/document/:id" element={
              <ProtectedRoute allowedRoles={['user']}>
                <DocumentDetail />
              </ProtectedRoute>
            } />
            <Route path="/history" element={
              <ProtectedRoute allowedRoles={['user']}>
                <HistoryPage />
              </ProtectedRoute>
            } />
            <Route path="/forensic" element={
              <ProtectedRoute allowedRoles={['user']}>
                <ForensicAuthPage />
              </ProtectedRoute>
            } />
            <Route path="/advocates" element={
              <ProtectedRoute allowedRoles={['user']}>
                <ConnectAdvocatePage />
              </ProtectedRoute>
            } />
            <Route path="/case-status" element={
              <ProtectedRoute allowedRoles={['user']}>
                <CaseStatusPage />
              </ProtectedRoute>
            } />
            <Route path="/assistant" element={
              <ProtectedRoute allowedRoles={['user']}>
                <AIAssistantPage />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute allowedRoles={['user']}>
                <ProfilePage />
              </ProtectedRoute>
            } />

            {/* Advocate Routes */}
            <Route path="/advocate/dashboard" element={
              <ProtectedRoute allowedRoles={['advocate']}>
                <AdvocateDashboard />
              </ProtectedRoute>
            } />
            <Route path="/advocate/cases" element={
              <ProtectedRoute allowedRoles={['advocate']}>
                <AdvocateCasesDashboard />
              </ProtectedRoute>
            } />
            <Route path="/advocate/case-management" element={
              <ProtectedRoute allowedRoles={['advocate']}>
                <CaseManagementPage />
              </ProtectedRoute>
            } />
            <Route path="/advocate/document-review" element={
              <ProtectedRoute allowedRoles={['advocate']}>
                <DocumentReviewPage />
              </ProtectedRoute>
            } />
            <Route path="/advocate/client-chat" element={
              <ProtectedRoute allowedRoles={['advocate']}>
                <ClientChatPage />
              </ProtectedRoute>
            } />
            <Route path="/advocate/assistant" element={
              <ProtectedRoute allowedRoles={['advocate']}>
                <AIAssistantPage />
              </ProtectedRoute>
            } />

            {/* Admin Routes */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPanel />
              </ProtectedRoute>
            } />
          </Routes>
        </div>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;