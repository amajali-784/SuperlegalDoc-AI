import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useContext(AuthContext);
  
  // Check if this is an admin route
  const isAdminRoute = allowedRoles && allowedRoles.includes('admin');
  const adminToken = localStorage.getItem('adminToken');

  // For admin routes, check admin token immediately (don't wait for AuthContext)
  if (isAdminRoute) {
    if (!adminToken) {
      return <Navigate to="/admin/login" replace />;
    }
    return children;
  }

  // For regular routes, wait for AuthContext to load
  if (loading) {
    return <div>Loading...</div>;
  }

  // For regular routes, check user
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on user role
    switch (user.role) {
      case 'user':
        return <Navigate to="/dashboard" replace />;
      case 'advocate':
        return <Navigate to="/advocate/dashboard" replace />;
      case 'admin':
        return <Navigate to="/admin" replace />;
      default:
        return <Navigate to="/" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;