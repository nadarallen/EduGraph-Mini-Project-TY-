import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children }) {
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

  // User is authenticated, render children
  return children;
}
