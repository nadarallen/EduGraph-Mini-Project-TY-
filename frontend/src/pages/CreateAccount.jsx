import { API } from "../api";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import "./CreateAccount.css";
import {
  auth,
  createUserWithEmailAndPassword,
} from "../firebase";

const CreateAccount = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "student"
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // 1. Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formData.email,
        formData.password
      );
      const idToken = await userCredential.user.getIdToken();

      // 2. Create corresponding MongoDB user via backend
      const res = await API.post("/auth/firebase-register", {
        name: formData.name,
        role: formData.role,
      }, {
        headers: { Authorization: `Bearer ${idToken}` }
      });

      if (res.status === 201) {
        // Sign out so user can explicitly login
        await auth.signOut();
        navigate("/login");
      }
    } catch (err) {
      console.error("Registration failed:", err);

      // Handle Firebase-specific errors
      if (err.code === "auth/email-already-in-use") {
        setError("This email is already registered. Try logging in instead.");
      } else if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else if (err.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else {
        setError(err.response?.data?.msg || "Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 }
  };

  return (
    <div className="create-account-container" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="create-account-form-wrapper"
      >
        <form className="create-account-form" onSubmit={handleSubmit} style={{ background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', padding: '2.5rem', borderRadius: '1.5rem', width: '400px' }}>
          <motion.h2 variants={itemVariants} style={{ color: 'white', marginBottom: '1.5rem', textAlign: 'center', fontSize: '1.8rem' }}>Create Node</motion.h2>

          {error && <motion.div variants={itemVariants} className="error-message" style={{ color: '#ef4444', background: 'rgba(239,68,68,0.1)', padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</motion.div>}

          <motion.div variants={itemVariants}>
            <input
              type="text"
              name="name"
              placeholder="Full Name"
              onChange={handleChange}
              required
              className="create-account-input"
              style={{ width: '100%', padding: '0.75rem', marginBottom: '1rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              onChange={handleChange}
              required
              className="create-account-input"
              style={{ width: '100%', padding: '0.75rem', marginBottom: '1rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <input
              type="password"
              name="password"
              placeholder="Password (min 6 characters)"
              onChange={handleChange}
              required
              minLength={6}
              className="create-account-input"
              style={{ width: '100%', padding: '0.75rem', marginBottom: '1rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <select
              name="role"
              className="role-select"
              onChange={handleChange}
              required
              style={{ width: '100%', padding: '0.75rem', marginBottom: '1.5rem', borderRadius: '0.5rem', background: 'rgba(255,255,255,1)', border: '1px solid rgba(255,255,255,0.1)', color: 'black' }}
            >
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
              <option value="admin">Admin</option>
            </select>
          </motion.div>

          <motion.button
            variants={itemVariants}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            disabled={loading}
            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', background: '#2563eb', color: 'white', fontWeight: 'bold', border: 'none', cursor: 'pointer' }}
          >
            {loading ? "Creating Node..." : "Establish Identity"}
          </motion.button>

          <motion.div variants={itemVariants} style={{ textAlign: 'center', marginTop: '1.5rem' }}>
            <button type="button" onClick={() => navigate('/login')} style={{ background: 'none', border: 'none', color: '#60a5fa', cursor: 'pointer', fontSize: '0.875rem' }}>
              Already have a node? Login
            </button>
          </motion.div>
        </form>
      </motion.div>
    </div>
  );
};

export default CreateAccount;
