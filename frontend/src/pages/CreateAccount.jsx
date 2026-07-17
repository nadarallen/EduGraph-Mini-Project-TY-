import { API } from "../api";
import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit, Copy, Check, Eye, EyeOff, ArrowRight, Shield, Fingerprint } from "lucide-react";
import Background3D from "../components/background/Background3D";
import Navbar from "../components/layout/Navbar";
import {
  auth,
  createUserWithEmailAndPassword,
} from "../firebase";

const CreateAccount = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: "",
    password: "",
    confirmPassword: "",
    role: "student",
    graphId: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const graphIdRef = useRef(null);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    if (error) setError("");
  };

  // --- Password strength checker ---
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { level: 0, label: "", color: "" };
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 10) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 1) return { level: 1, label: "Weak", color: "#ef4444" };
    if (score <= 2) return { level: 2, label: "Fair", color: "#f59e0b" };
    if (score <= 3) return { level: 3, label: "Good", color: "#3b82f6" };
    return { level: 4, label: "Strong", color: "#10b981" };
  };

  const strength = getPasswordStrength(formData.password);

  // --- Step 1: Generate Graph ID ---
  const handleGenerateGraphId = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setError("Please enter your Full Name.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await API.post("/auth/generate-graph-id", { name: formData.name.trim() });
      setFormData((prev) => ({ ...prev, graphId: res.data.graphId }));
      setStep(2);
    } catch (err) {
      console.error("Failed to generate Graph ID:", err);
      setError(err.response?.data?.msg || "Failed to generate Graph ID. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  // --- Copy Graph ID ---
  const handleCopyGraphId = async () => {
    try {
      await navigator.clipboard.writeText(formData.graphId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      if (graphIdRef.current) {
        const range = document.createRange();
        range.selectNodeContents(graphIdRef.current);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  };

  // --- Step 2: Finalize registration ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      // Create pseudo-email using Graph ID to bypass Firebase email requirement
      const dummyEmail = `${formData.graphId}@graphedu.local`;

      // 1. Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        dummyEmail,
        formData.password
      );
      const idToken = await userCredential.user.getIdToken();

      // 2. Create corresponding MongoDB user via backend
      const res = await API.post(
        "/auth/firebase-register",
        {
          name: formData.name,
          role: formData.role,
          graphId: formData.graphId,
        },
        {
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );

      if (res.status === 201) {
        // Sign out so user can explicitly login
        await auth.signOut();
        setStep(3); // Show success before redirecting
        setTimeout(() => navigate("/login"), 2500);
      }
    } catch (err) {
      console.error("Registration failed:", err);

      if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else if (err.code === "auth/email-already-in-use") {
        setError("An account with this identity already exists.");
      } else {
        setError(
          err.response?.data?.msg ||
            err.message ||
            "Registration failed. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  // --- Animations ---
  const containerVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: 0.5, staggerChildren: 0.08 },
    },
    exit: {
      opacity: 0,
      scale: 0.95,
      transition: { duration: 0.3 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
  };

  const graphIdRevealVariants = {
    hidden: { opacity: 0, scale: 0.8, y: 20 },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: { type: "spring", stiffness: 200, damping: 15, delay: 0.2 },
    },
  };

  // --- Step indicator ---
  const StepIndicator = () => (
    <div className="flex items-center justify-center gap-2 mb-6">
      {[1, 2, 3].map((s) => (
        <div key={s} className="flex items-center gap-2">
          <motion.div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-500 ${
              step >= s
                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                : "bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500"
            }`}
            animate={step === s ? { scale: [1, 1.15, 1] } : {}}
            transition={{ duration: 0.5 }}
          >
            {step > s ? (
              <Check className="w-4 h-4" />
            ) : (
              s
            )}
          </motion.div>
          {s < 3 && (
            <div
              className={`w-8 h-0.5 rounded transition-all duration-500 ${
                step > s
                  ? "bg-blue-600"
                  : "bg-slate-200 dark:bg-slate-700"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen font-sans text-slate-800 dark:text-slate-100 flex flex-col overflow-hidden">
      <Background3D variant="network" />
      <Navbar type="landing" />

      <div className="flex-1 flex items-center justify-center p-6 relative z-10">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="glass-card-login w-full max-w-[460px] p-10 rounded-3xl relative transition-transform duration-100"
        >
          {/* Decorative gradient line */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent rounded-b-full opacity-70" />

          {/* Header */}
          <motion.div variants={itemVariants} className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-900/30 mb-4 ring-1 ring-blue-100 dark:ring-blue-800 shadow-sm">
              {step === 2 ? (
                <Fingerprint className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              ) : step === 3 ? (
                <Shield className="w-8 h-8 text-emerald-500" />
              ) : (
                <BrainCircuit className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              )}
            </div>
            <h1 className="text-3xl font-bold mb-2 tracking-tight">
              {step === 1
                ? "Create Node"
                : step === 2
                ? "Your Identity"
                : "Node Established"}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              {step === 1
                ? "Join the Knowledge Graph Network"
                : step === 2
                ? "Secure your unique Graph ID"
                : "Redirecting to login..."}
            </p>
          </motion.div>

          <StepIndicator />

          {/* Error Display */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, x: -10, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: -10, height: 0 }}
                className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* =================== STEP 1: Name & Role =================== */}
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.form
                key="step-1"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={containerVariants}
                onSubmit={handleGenerateGraphId}
                className="space-y-5"
              >
                {/* Name Input */}
                <motion.div variants={itemVariants} className="input-group">
                  <input
                    type="text"
                    name="name"
                    id="create-name"
                    className="input-field"
                    placeholder=" "
                    value={formData.name}
                    onChange={handleChange}
                    required
                    autoFocus
                  />
                  <label htmlFor="create-name" className="input-label">
                    Full Name
                  </label>
                </motion.div>

                {/* Role Selection */}
                <motion.div variants={itemVariants}>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                    Select Role
                  </label>
                  <div className="flex gap-3 relative bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl">
                    <motion.div
                      className="absolute top-1 bottom-1 rounded-lg bg-blue-600 shadow-lg shadow-blue-500/20"
                      initial={false}
                      animate={{
                        width: "calc(50% - 4px)",
                        left:
                          formData.role === "student"
                            ? "4px"
                            : "calc(50%)",
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 30,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((p) => ({ ...p, role: "student" }))
                      }
                      className={`flex-1 py-2.5 px-4 rounded-lg font-semibold relative z-10 transition-colors duration-300 ${
                        formData.role === "student"
                          ? "text-white"
                          : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      🎓 Student
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((p) => ({ ...p, role: "faculty" }))
                      }
                      className={`flex-1 py-2.5 px-4 rounded-lg font-semibold relative z-10 transition-colors duration-300 ${
                        formData.role === "faculty"
                          ? "text-white"
                          : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      👨‍🏫 Faculty
                    </button>
                  </div>
                </motion.div>

                {/* How Graph ID works */}
                <motion.div
                  variants={itemVariants}
                  className="flex items-start gap-3 p-3 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30"
                >
                  <Fingerprint className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Your <strong className="text-blue-600 dark:text-blue-400">Graph ID</strong> is a unique 8-character code
                    generated from your name. Use it to log in — no email needed.
                  </p>
                </motion.div>

                {/* Submit */}
                <motion.div variants={itemVariants}>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-blue-500/20 transition-all relative overflow-hidden group flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <motion.div
                          className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                          animate={{ rotate: 360 }}
                          transition={{
                            repeat: Infinity,
                            duration: 0.8,
                            ease: "linear",
                          }}
                        />
                        Generating...
                      </>
                    ) : (
                      <>
                        Generate Graph ID
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                    <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12" />
                  </motion.button>
                </motion.div>
              </motion.form>
            )}

            {/* =================== STEP 2: Graph ID Reveal + Password =================== */}
            {step === 2 && (
              <motion.form
                key="step-2"
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={containerVariants}
                onSubmit={handleSubmit}
                className="space-y-5"
              >
                {/* Graph ID Reveal Card */}
                <motion.div
                  variants={graphIdRevealVariants}
                  className="relative overflow-hidden rounded-2xl p-6 text-center"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(56,189,248,0.08) 0%, rgba(59,130,246,0.12) 50%, rgba(139,92,246,0.08) 100%)",
                    border: "1px solid rgba(56,189,248,0.25)",
                  }}
                >
                  {/* Animated background shimmer */}
                  <motion.div
                    className="absolute inset-0 opacity-30"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent, rgba(56,189,248,0.15), transparent)",
                    }}
                    animate={{ x: ["-100%", "200%"] }}
                    transition={{
                      repeat: Infinity,
                      duration: 3,
                      ease: "linear",
                    }}
                  />

                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3 relative z-10">
                    Your Unique Graph ID
                  </p>

                  <div className="flex items-center justify-center gap-3 relative z-10">
                    <h3
                      ref={graphIdRef}
                      className="text-3xl font-mono font-bold tracking-[0.2em] bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 bg-clip-text text-transparent select-all"
                    >
                      {formData.graphId}
                    </h3>
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={handleCopyGraphId}
                      className="p-2 rounded-lg bg-white/10 hover:bg-white/20 dark:bg-slate-700/50 dark:hover:bg-slate-600/50 transition-colors border border-white/10"
                      title="Copy Graph ID"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Copy className="w-4 h-4 text-slate-400" />
                      )}
                    </motion.button>
                  </div>

                  <AnimatePresence>
                    {copied && (
                      <motion.p
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="text-emerald-400 text-xs mt-2 font-medium relative z-10"
                      >
                        ✓ Copied to clipboard!
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <p className="text-slate-400 dark:text-slate-500 text-xs mt-3 relative z-10">
                    ⚠ Save this ID — you'll need it to log in
                  </p>
                </motion.div>

                {/* Password Input */}
                <motion.div variants={itemVariants} className="input-group">
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      id="create-password"
                      className="input-field pr-12"
                      placeholder=" "
                      value={formData.password}
                      onChange={handleChange}
                      required
                      minLength={6}
                      autoFocus
                    />
                    <label htmlFor="create-password" className="input-label">
                      Create Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Password Strength Bar */}
                  {formData.password && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="mt-2"
                    >
                      <div className="flex gap-1">
                        {[1, 2, 3, 4].map((i) => (
                          <motion.div
                            key={i}
                            className="h-1 flex-1 rounded-full"
                            initial={{ scaleX: 0 }}
                            animate={{
                              scaleX: strength.level >= i ? 1 : 0,
                              backgroundColor:
                                strength.level >= i
                                  ? strength.color
                                  : "rgb(203 213 225)",
                            }}
                            transition={{ duration: 0.3, delay: i * 0.05 }}
                            style={{ originX: 0 }}
                          />
                        ))}
                      </div>
                      <p
                        className="text-xs mt-1 font-medium"
                        style={{ color: strength.color }}
                      >
                        {strength.label}
                      </p>
                    </motion.div>
                  )}
                </motion.div>

                {/* Confirm Password */}
                <motion.div variants={itemVariants} className="input-group">
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      name="confirmPassword"
                      id="confirm-password"
                      className="input-field pr-12"
                      placeholder=" "
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                      minLength={6}
                    />
                    <label htmlFor="confirm-password" className="input-label">
                      Confirm Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                    >
                      {showConfirm ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {/* Match indicator */}
                  {formData.confirmPassword && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`text-xs mt-1 font-medium ${
                        formData.password === formData.confirmPassword
                          ? "text-emerald-500"
                          : "text-red-400"
                      }`}
                    >
                      {formData.password === formData.confirmPassword
                        ? "✓ Passwords match"
                        : "✗ Passwords don't match"}
                    </motion.p>
                  )}
                </motion.div>

                {/* Submit */}
                <motion.div variants={itemVariants}>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-emerald-500/20 transition-all relative overflow-hidden group flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <motion.div
                          className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                          animate={{ rotate: 360 }}
                          transition={{
                            repeat: Infinity,
                            duration: 0.8,
                            ease: "linear",
                          }}
                        />
                        Establishing Node...
                      </>
                    ) : (
                      <>
                        <Shield className="w-4 h-4" />
                        Establish Identity
                      </>
                    )}
                    <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12" />
                  </motion.button>
                </motion.div>

                {/* Back button */}
                <motion.div variants={itemVariants} className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setFormData((p) => ({ ...p, graphId: "", password: "", confirmPassword: "" }));
                    }}
                    className="text-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    ← Back to name entry
                  </button>
                </motion.div>
              </motion.form>
            )}

            {/* =================== STEP 3: Success =================== */}
            {step === 3 && (
              <motion.div
                key="step-3"
                initial="hidden"
                animate="visible"
                variants={containerVariants}
                className="text-center py-6 space-y-4"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 15 }}
                  className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30"
                >
                  <Check className="w-10 h-10 text-emerald-500" />
                </motion.div>

                <motion.h3
                  variants={itemVariants}
                  className="text-xl font-bold text-slate-800 dark:text-white"
                >
                  Node Established!
                </motion.h3>

                <motion.div
                  variants={itemVariants}
                  className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/50"
                >
                  <p className="text-xs text-slate-400 dark:text-slate-500 mb-1">
                    Your Graph ID
                  </p>
                  <p className="text-lg font-mono font-bold tracking-wider text-blue-600 dark:text-blue-400">
                    {formData.graphId}
                  </p>
                </motion.div>

                <motion.p
                  variants={itemVariants}
                  className="text-sm text-slate-400 dark:text-slate-500"
                >
                  Redirecting to login...
                </motion.p>

                {/* Animated loading dots */}
                <div className="flex justify-center gap-1.5">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="w-2 h-2 rounded-full bg-blue-500"
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{
                        repeat: Infinity,
                        duration: 1,
                        delay: i * 0.2,
                      }}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Footer link */}
          {step !== 3 && (
            <motion.div
              variants={itemVariants}
              className="mt-6 text-center"
            >
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Already have a node?{" "}
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="text-blue-600 dark:text-blue-400 font-medium hover:underline hover:text-blue-700 dark:hover:text-blue-300"
                >
                  Login
                </button>
              </p>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default CreateAccount;
