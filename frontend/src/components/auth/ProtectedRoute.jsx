import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const auth = useAuth();

  // Check if auth context is loaded
  if (!auth) {
    return <div>Loading...</div>;
  }

  const { user, firebaseUser, loading } = auth;
  const location = useLocation();

  // Still loading auth state
  if (loading) {
    return <div>Loading...</div>;
  }

  // If no Firebase user OR no MongoDB profile, redirect to login
  if (!firebaseUser || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Role-based guard: if allowedRoles is specified, check if user's role is permitted
  if (allowedRoles && allowedRoles.length > 0) {
    if (!allowedRoles.includes(user.role)) {
      // Redirect to the correct dashboard based on actual role
      if (user.role === 'faculty') {
        return <Navigate to="/faculty/dashboard" replace />;
      } else if (user.role === 'admin') {
        return <Navigate to="/admin" replace />;
      } else {
        return <Navigate to="/dashboard" replace />;
      }
    }
  }

  // User is authenticated and authorized, render children
  return children;
}
