import axios from 'axios';

// Create axios instance with default config
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests if available
api.interceptors.request.use(
  (config) => {
    // Check if this is an admin route
    const isAdminRoute = config.url?.includes('/admin/') && !config.url?.includes('/admin/login');
    const token = isAdminRoute
      ? localStorage.getItem('adminToken')
      : localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle token expiration
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    // Handle blob error responses - when API returns JSON error but responseType is 'blob'
    if (error.config?.responseType === 'blob' && error.response?.data instanceof Blob) {
      const contentType = error.response.headers['content-type'] || '';
      if (contentType.includes('application/json')) {
        try {
          const text = await error.response.data.text();
          const errorData = JSON.parse(text);
          // Replace blob with parsed error data
          error.response.data = errorData;
        } catch (e) {
          // Not JSON or parse failed, keep original error
          console.warn('Failed to parse blob error response:', e);
        }
      }
    }
    
    if (error.response && error.response.status === 401) {
      // Check if this is an admin route
      const isAdminRoute = error.config?.url?.includes('/admin/') && !error.config?.url?.includes('/admin/login');

      if (isAdminRoute) {
        // Admin token expired or invalid
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminId');
        window.location.href = '/admin/login';
      } else {
        // User token expired or invalid
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const register = (userData) => api.post('/auth/register', userData);
export const login = (credentials) => api.post('/auth/login', credentials);
export const forgotPassword = (data) => api.post('/auth/forgot-password', data);
export const resetPassword = (data) => api.post('/auth/reset-password', data);

// User API calls
export const getCurrentUser = () => api.get('/user/me');

// Document API calls
export const uploadDocument = (formData) => api.post('/documents/upload', formData, {
  headers: {
    'Content-Type': 'multipart/form-data'
  }
});
export const getDocumentById = (id) => api.get(`/documents/${id}`);
export const getDocumentByIdForAdvocate = (id) => api.get(`/documents/${id}/advocate`);
export const getUserDocuments = () => api.get('/documents');
export const runForensicAnalysis = (id, language = 'english') => {
  return api.post(`/documents/${id}/forensic`, { language });
};
export const generateMurfVoice = (id, text, language = 'english') => {
  return api.post(`/documents/${id}/murf-voice`, { text, language });
};
export const getDocumentFile = (id) => api.get(`/documents/${id}/file`, { responseType: 'blob' });

// Function to get document file for advocate (case-based access)
export const getDocumentFileForAdvocate = (id) => api.get(`/documents/${id}/file/advocate`, { responseType: 'blob' });

// Function to get authenticated document file URL
export const getDocumentFileUrl = (id, isAdvocate = false) => {
  const token = localStorage.getItem('token');
  const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
  // Remove '/api' from base URL since the route is already '/documents'
  const cleanBaseUrl = baseUrl.replace('/api', '');
  const endpoint = isAdvocate ? `/api/documents/${id}/file/advocate` : `/api/documents/${id}/file`;
  return `${cleanBaseUrl}${endpoint}?token=${token}`;
};

export const deleteDocument = (id) => api.delete(`/documents/${id}`);

// Case API calls
export const createCase = (caseData) => api.post('/cases', caseData);
export const getUserCases = () => api.get('/cases/user');
export const getAdvocateCases = () => api.get('/cases/advocate');
export const updateCaseStatus = (id, statusData) => api.post(`/cases/${id}/status`, statusData);
export const addCaseMessage = (id, messageData) => api.post(`/cases/${id}/message`, messageData);

// Advocate API calls
export const getAdvocateProfile = () => api.get('/advocates/profile');
export const updateAdvocateProfile = (profileData) => api.post('/advocates/profile', profileData);
export const getAdvocates = () => api.get('/advocates/list');

// Admin API calls
export const adminLogin = (credentials) => api.post('/admin/login', credentials);
export const getAllUsers = () => api.get('/admin/users');
export const getAllAdvocates = () => api.get('/admin/advocates');
export const getAdvocateDataset = () => api.get('/admin/advocates/dataset');
export const deleteUser = (userId) => api.delete(`/admin/users/${userId}`);
export const banUser = (userId, banned) => api.put(`/admin/users/${userId}/ban`, { banned });
export const approveAdvocate = (userId) => api.post(`/admin/advocates/${userId}/approve`);
export const banAdvocate = (userId, banned) => api.put(`/admin/advocates/${userId}/ban`, { banned });
export const deleteAdvocate = (userId) => api.delete(`/admin/advocates/${userId}`);
export const getAuditLogs = () => api.get('/admin/auditlogs');
export const getAcceptedCases = () => api.get('/admin/cases/accepted');

export default api;