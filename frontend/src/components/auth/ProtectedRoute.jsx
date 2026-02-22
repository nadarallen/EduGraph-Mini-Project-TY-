import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const auth = useAuth(); // get the auth state

  // Check if auth is null (context not yet loaded)
  if (!auth) {
    return <div>Loading...</div>; // or a spinner
  }

  const { user } = auth;
  const location = useLocation();

  // If user not logged in, redirect to login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If user exists, render the protected children
  return children;
}
