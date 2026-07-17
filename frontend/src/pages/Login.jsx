import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrainCircuit } from 'lucide-react';
import { motion } from 'framer-motion';
import Background3D from '../components/background/Background3D';
import Navbar from '../components/layout/Navbar';
import { API } from "../api";
import { useAuth } from "../context/AuthContext";
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
} from "../firebase";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [userRole, setUserRole] = useState('student');
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [pendingGoogleUser, setPendingGoogleUser] = useState(null);

  // ---- Email/Password Login via Firebase ----
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    let email = e.target.username.value.trim();
    const password = e.target.password.value;

    // Support Graph ID login by appending dummy domain if no '@' exists
    if (!email.includes('@')) {
      email = email.toUpperCase() + "@graphedu.local";
    }

    try {
      // 1. Sign in with Firebase
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await userCredential.user.getIdToken();

      // 2. Sync with MongoDB backend
      const res = await API.post("/auth/firebase-login", { role: userRole }, {
        headers: { Authorization: `Bearer ${idToken}` }
      });

      const actualRole = res.data.user.role;

      // 3. Validate: selected role must match the user's actual role
      if (actualRole !== userRole) {
        await auth.signOut();
        setError(
          actualRole === 'student'
            ? "This is a Student account. Please select the Student tab to log in."
            : actualRole === 'faculty'
            ? "This is a Faculty account. Please select the Faculty tab to log in."
            : actualRole === 'admin'
            ? "This is an Admin account. Please select the Admin tab to log in."
            : `This account has the role "${actualRole}". Please select the correct tab.`
        );
        return;
      }

      login(res.data.user);
      localStorage.setItem("userRole", actualRole);

      if (actualRole === 'faculty') {
        navigate("/faculty/dashboard");
      } else if (actualRole === 'admin') {
        navigate("/admin");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error("Login failed:", err);
      const firebaseMsg = err.code?.replace("auth/", "").replace(/-/g, " ") || "";
      const backendMsg = err.response?.data?.msg || "";
      setError(backendMsg || firebaseMsg || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ---- Google Sign-In ----
  const handleGoogleSignIn = async () => {
    setError("");
    setGoogleLoading(true);

    try {
      // 1. Sign in with Google via Firebase popup
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();

      // 2. Try to login/sync with MongoDB
      const res = await API.post("/auth/firebase-login", { role: userRole }, {
        headers: { Authorization: `Bearer ${idToken}` }
      });

      if (res.data.user) {
        const actualRole = res.data.user.role;

        // Validate: selected role must match actual role
        if (actualRole !== userRole) {
          await auth.signOut();
          setError(
            actualRole === 'student'
              ? "This Google account is registered as a Student. Please select the Student tab."
              : actualRole === 'faculty'
              ? "This Google account is registered as Faculty. Please select the Faculty tab."
              : actualRole === 'admin'
              ? "This Google account is registered as Admin. Please select the Admin tab."
              : `This account has the role "${actualRole}". Please select the correct tab.`
          );
          return;
        }

        login(res.data.user);
        localStorage.setItem("userRole", actualRole);

        if (actualRole === 'faculty') {
          navigate("/faculty/dashboard");
        } else if (actualRole === 'admin') {
          navigate("/admin");
        } else {
          navigate("/dashboard");
        }
      }
    } catch (err) {
      console.error("Google Sign-In error:", err);

      // If backend says "needsRole", this is a first-time Google user → ask for role
      if (err.response?.data?.needsRole) {
        setPendingGoogleUser(auth.currentUser);
        setShowRoleModal(true);
      } else {
        const fallbackMsg = err.message || "Google Sign-In failed. Please try again.";
        setError(err.response?.data?.msg || fallbackMsg);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  // ---- Complete first-time Google login with role selection ----
  const completeGoogleLogin = async (selectedRole) => {
    setShowRoleModal(false);
    setLoading(true);

    try {
      const idToken = await pendingGoogleUser.getIdToken();
      const res = await API.post("/auth/firebase-login", { role: selectedRole }, {
        headers: { Authorization: `Bearer ${idToken}` }
      });

      login(res.data.user);
      localStorage.setItem("userRole", res.data.user.role);

      if (res.data.user.role === 'faculty') {
        navigate("/faculty/dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error("Error completing Google login:", err);
      setError(err.response?.data?.msg || "Failed to complete login.");
    } finally {
      setLoading(false);
      setPendingGoogleUser(null);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.5,
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen font-sans text-slate-800 dark:text-slate-100 flex flex-col overflow-hidden">
      <Background3D variant="network" />
      <Navbar type="landing" />

      <div className="flex-1 flex items-center justify-center p-6 relative z-10 text-slate-800 dark:text-white">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          id="login-card"
          className="glass-card-login w-full max-w-[440px] p-10 rounded-3xl relative transition-transform duration-100"
        >
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent rounded-b-full opacity-70"></div>

          <motion.div variants={itemVariants} className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-900/30 mb-4 ring-1 ring-blue-100 dark:ring-blue-800 shadow-sm">
              <BrainCircuit className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-3xl font-bold mb-2 tracking-tight">
              {userRole === 'faculty' ? 'Faculty Portal' : userRole === 'admin' ? 'Admin Portal' : 'Student Portal'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Enter the Knowledge Graph
            </p>
            {error && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm animate-pulse"
              >
                {error}
              </motion.div>
            )}
          </motion.div>

          {/* Role Selection */}
          <motion.div variants={itemVariants} className="flex gap-0 mb-6 relative bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl">
            <motion.div
              className="absolute top-1 bottom-1 rounded-lg bg-blue-600 shadow-lg shadow-blue-500/20"
              initial={false}
              animate={{
                width: 'calc(33.333% - 3px)',
                left: userRole === 'student' ? '4px' : userRole === 'faculty' ? 'calc(33.333% + 0px)' : 'calc(66.666% - 2px)',
              }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            />
            <button
              type="button"
              onClick={() => setUserRole('student')}
              className={`flex-1 py-2.5 px-3 rounded-lg font-semibold relative z-10 transition-colors duration-300 text-sm ${userRole === 'student' ? 'text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              🎓 Student
            </button>
            <button
              type="button"
              onClick={() => setUserRole('faculty')}
              className={`flex-1 py-2.5 px-3 rounded-lg font-semibold relative z-10 transition-colors duration-300 text-sm ${userRole === 'faculty' ? 'text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              👨‍🏫 Faculty
            </button>
            <button
              type="button"
              onClick={() => setUserRole('admin')}
              className={`flex-1 py-2.5 px-3 rounded-lg font-semibold relative z-10 transition-colors duration-300 text-sm ${userRole === 'admin' ? 'text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              🛡️ Admin
            </button>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <motion.div variants={itemVariants} className="input-group">
              <input type="text" id="username" className="input-field" placeholder=" " required />
              <label htmlFor="username" className="input-label">Graph ID</label>
            </motion.div>

            <motion.div variants={itemVariants} className="input-group">
              <input type="password" id="password" className="input-field" placeholder=" " required />
              <label htmlFor="password" className="input-label">Password</label>
            </motion.div>

            <motion.div variants={itemVariants} className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors">
                <input type="checkbox" className="rounded bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500" />
                Remember node
              </label>
              <a href="#" className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium transition-colors">
                Lost access?
              </a>
            </motion.div>

            <motion.div variants={itemVariants}>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-blue-500/20 transition-all active:scale-[0.98] relative overflow-hidden group"
              >
                {loading ? "Initializing..." : "Initialize Session"}
              </motion.button>
            </motion.div>
          </form>

          {/* Divider */}
          <motion.div variants={itemVariants} className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-slate-300 dark:bg-slate-600"></div>
            <span className="text-slate-400 dark:text-slate-500 text-sm font-medium">or</span>
            <div className="flex-1 h-px bg-slate-300 dark:bg-slate-600"></div>
          </motion.div>

          {/* Google Sign-In Button */}
          <motion.div variants={itemVariants}>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 py-3.5 rounded-xl font-semibold shadow-sm transition-all"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              {googleLoading ? "Signing in..." : "Sign in with Google"}
            </motion.button>
          </motion.div>

          <motion.div variants={itemVariants} className="mt-8 text-center">
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Don't have a node yet? <button onClick={() => navigate('/create-account')} className="text-blue-600 dark:text-blue-400 font-medium hover:underline hover:text-blue-700 dark:hover:text-blue-300">Join the Network</button>
            </p>
          </motion.div>

        </motion.div>
      </div>

      {/* Role Selection Modal — for first-time Google Sign-In users */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-800 rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl border border-slate-200 dark:border-slate-700"
          >
            <h2 className="text-xl font-bold mb-2 text-slate-800 dark:text-white">Welcome to EduGraph!</h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
              Select your role to get started with Google Sign-In.
            </p>
            <div className="space-y-3">
              <button
                onClick={() => completeGoogleLogin('student')}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
              >
                🎓 I'm a Student
              </button>
              <button
                onClick={() => completeGoogleLogin('faculty')}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors"
              >
                👨‍🏫 I'm a Faculty Member
              </button>
            </div>
            <button
              onClick={() => { setShowRoleModal(false); setPendingGoogleUser(null); }}
              className="w-full mt-4 py-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 text-sm transition-colors"
            >
              Cancel
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
