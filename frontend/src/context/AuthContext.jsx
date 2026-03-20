import React, { createContext, useState, useContext, useEffect } from 'react';
import {
  auth,
  onAuthStateChanged,
  signOut as firebaseSignOut,
} from '../firebase';
import { API } from '../api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  }); // MongoDB user profile

  const [firebaseUser, setFirebaseUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? { uid: 'mock-bypassed', getIdToken: async () => 'mock-token' } : null;
  }); // Firebase auth user

  const [loading, setLoading] = useState(true);

  // Listen to Firebase auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (fbUser) {
        try {
          // Get the Firebase ID token
          const idToken = await fbUser.getIdToken();

          // Fetch the MongoDB profile from backend
          const res = await API.get('/auth/me', {
            headers: { Authorization: `Bearer ${idToken}` },
          });

          const mongoUser = res.data.user;
          setUser(mongoUser);
          localStorage.setItem('user', JSON.stringify(mongoUser));
          localStorage.setItem('userRole', mongoUser.role);
        } catch (err) {
          console.error('Error fetching user profile:', err);
          // User exists in Firebase but not in MongoDB yet (new Google user)
          if (err.response?.status === 404) {
            setUser(null);
          }
        }
      } else {
        // MOCK BYPASS: Prevent Firebase from wiping our local Hardcoded User on initialization!
        const savedStr = localStorage.getItem('user');
        if (savedStr) {
            const saved = JSON.parse(savedStr);
            if (saved.name === "User1") {
                setLoading(false);
                return;
            }
        }

        // User actually signed out natively
        setUser(null);
        localStorage.removeItem('user');
        localStorage.removeItem('userRole');
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Login: set the MongoDB user profile after Firebase login
  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('userRole', userData.role);
    
    // Spoof Firebase context for ProtectedRoute bypass
    if (userData.name === "User1") {
      setFirebaseUser({ uid: 'mock-bypassed', email: userData.email, getIdToken: async () => 'mock-token' });
    }
  };

  // Logout: sign out of Firebase (which triggers onAuthStateChanged)
  const logout = async () => {
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      console.error('Logout error:', err);
    }
    setUser(null);
    setFirebaseUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
  };

  // Helper to get Firebase ID token for API calls
  const getIdToken = async () => {
    if (firebaseUser) {
      return await firebaseUser.getIdToken();
    }
    return null;
  };

  return (
    <AuthContext.Provider value={{ user, firebaseUser, login, logout, loading, getIdToken }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);