import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrainCircuit } from 'lucide-react';
import { motion } from 'framer-motion';
import Background3D from '../components/background/Background3D';
import Navbar from '../components/layout/Navbar';
import { API } from "../api";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [userRole, setUserRole] = useState('student'); // 'student' or 'faculty'

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const email = e.target.username.value;
    const password = e.target.password.value;

    try {
      const res = await API.post("/auth/login", { email, password });
      login(res.data.user);
      localStorage.setItem("userRole", userRole);

      if (userRole === 'faculty') {
        navigate("/faculty/dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error("Login failed:", err.response?.data?.msg || err.message);
      setError(err.response?.data?.msg || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  }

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
              {userRole === 'faculty' ? 'Faculty Portal' : 'Student Portal'}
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
          <motion.div variants={itemVariants} className="flex gap-3 mb-6 relative bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl">
            <motion.div
              className="absolute top-1 bottom-1 rounded-lg bg-blue-600 shadow-lg shadow-blue-500/20"
              initial={false}
              animate={{
                width: 'calc(50% - 4px)',
                left: userRole === 'student' ? '4px' : 'calc(50%)',
              }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            />
            <button
              type="button"
              onClick={() => setUserRole('student')}
              className={`flex-1 py-2.5 px-4 rounded-lg font-semibold relative z-10 transition-colors duration-300 ${userRole === 'student' ? 'text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => setUserRole('faculty')}
              className={`flex-1 py-2.5 px-4 rounded-lg font-semibold relative z-10 transition-colors duration-300 ${userRole === 'faculty' ? 'text-white' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
            >
              Faculty
            </button>
          </motion.div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <motion.div variants={itemVariants} className="input-group">
              <input type="text" id="username" className="input-field" placeholder=" " required />
              <label htmlFor="username" className="input-label">Graph ID / Email</label>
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

          <motion.div variants={itemVariants} className="mt-8 text-center">
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Don't have a node yet? <button onClick={() => navigate('/create-account')} className="text-blue-600 dark:text-blue-400 font-medium hover:underline hover:text-blue-700 dark:hover:text-blue-300">Join the Network</button>
            </p>
          </motion.div>

        </motion.div>
      </div>
    </div>
  );
}
