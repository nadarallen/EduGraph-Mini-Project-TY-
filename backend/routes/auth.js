// backend/routes/auth.js
import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import firebaseAuth from "../middleware/firebaseAuth.js";

const router = express.Router();

// ---------------------- LEGACY REGISTER (kept for compatibility) ----------------------
router.post("/register", async (req, res) => {
  try {
    console.log("REGISTER BODY:", req.body);

    const { name, email, password, subject, role } = req.body;

    // Validate required fields
    if (!name || !email || !password || !role) {
      return res.status(400).json({ msg: "Name, email, password and role are required" });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ msg: "Email already exists" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      subject,
      role,
    });

    // Respond with user info (excluding password)
    res.status(201).json({
      msg: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        subject: user.subject,
      },
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err);

    if (err.name === "ValidationError") {
      return res.status(400).json({ msg: err.message });
    }

    res.status(500).json({ msg: "Server error" });
  }
});

// ---------------------- LEGACY LOGIN (kept for compatibility) ----------------------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check required fields
    if (!email || !password) {
      return res.status(400).json({ msg: "Email and password are required" });
    }

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ msg: "Invalid credentials" });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ msg: "Invalid credentials" });
    }

    // Login successful → return user info
    res.status(200).json({
      msg: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        subject: user.subject,
      },
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

// ---------------------- GENERATE GRAPH ID ----------------------
router.post("/generate-graph-id", async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ msg: "Name is required to generate Graph ID" });
    }

    // Clean name: remove non-alphabetic chars, uppercase it
    let cleanName = name.replace(/[^a-zA-Z]/g, "").toUpperCase();
    if (cleanName.length < 4) {
      cleanName = cleanName.padEnd(4, "X");
    } else {
      cleanName = cleanName.substring(0, 4);
    }

    let isUnique = false;
    let candidate = "";

    while (!isUnique) {
      const randomDigits = Math.floor(1000 + Math.random() * 9000).toString(); // 1000 to 9999
      candidate = `${cleanName}${randomDigits}`;
      
      const existingUser = await User.findOne({ graphId: candidate });
      if (!existingUser) {
        isUnique = true;
      }
    }

    res.status(200).json({ graphId: candidate });
  } catch (err) {
    console.error("GENERATE GRAPH ID ERROR:", err);
    res.status(500).json({ msg: "Server error generating Graph ID" });
  }
});

// ===================== FIREBASE AUTH ROUTES =====================

// ---------------------- FIREBASE LOGIN ----------------------
// Called after Firebase client-side login (email or Google).
// Finds or creates the MongoDB user linked to this Firebase UID.
router.post("/firebase-login", firebaseAuth, async (req, res) => {
  try {
    const { uid, email, name } = req.firebaseUser;
    const { role } = req.body; // Role is sent from frontend for first-time Google logins

    // 1. Try finding user by firebaseUid
    let user = await User.findOne({ firebaseUid: uid });

    // 2. If not found by UID, try matching by email (for migrated legacy users)
    if (!user) {
      user = await User.findOne({ email });

      if (user) {
        // Link existing MongoDB user to Firebase
        user.firebaseUid = uid;
        if (!user.authProvider || user.authProvider === "email") {
          // Keep authProvider as-is for email users, update for Google
          const firebaseUser = await (await import("../config/firebaseAdmin.js")).default
            .auth()
            .getUser(uid);
          const isGoogle = firebaseUser.providerData?.some(
            (p) => p.providerId === "google.com"
          );
          if (isGoogle) user.authProvider = "google";
        }
        await user.save();
        console.log(`✅ Linked existing user ${email} to Firebase UID ${uid}`);
      }
    }

    // 3. If still no user found → first-time Google login, create new user
    if (!user) {
      if (!role) {
        return res.status(400).json({
          msg: "Role is required for first-time login",
          needsRole: true,
        });
      }

      user = await User.create({
        name: name || email.split("@")[0],
        email,
        firebaseUid: uid,
        authProvider: "google",
        role,
      });
      console.log(`✅ Created new user ${email} via Google Sign-In`);
    }

    res.status(200).json({
      msg: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        subject: user.subject,
        authProvider: user.authProvider,
      },
    });
  } catch (err) {
    console.error("FIREBASE LOGIN ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

// ---------------------- FIREBASE REGISTER ----------------------
// Called after Firebase client-side createUserWithEmailAndPassword.
// Creates corresponding MongoDB user.
router.post("/firebase-register", firebaseAuth, async (req, res) => {
  try {
    const { uid, email, name: firebaseName } = req.firebaseUser;
    const { name, role, subject, graphId } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { firebaseUid: uid }],
    });
    if (existingUser) {
      return res.status(409).json({ msg: "User already exists" });
    }

    // Validate required fields
    if (!role) {
      return res.status(400).json({ msg: "Role is required" });
    }

    // Create MongoDB user
    const user = await User.create({
      name: name || firebaseName || email.split("@")[0],
      email,
      firebaseUid: uid,
      authProvider: "email",
      role,
      subject,
      graphId,
    });

    res.status(201).json({
      msg: "User registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        subject: user.subject,
        authProvider: user.authProvider,
      },
    });
  } catch (err) {
    console.error("FIREBASE REGISTER ERROR:", err);

    if (err.name === "ValidationError") {
      return res.status(400).json({ msg: err.message });
    }

    res.status(500).json({ msg: "Server error" });
  }
});

// ---------------------- GET CURRENT USER PROFILE ----------------------
// Used by AuthContext to fetch the MongoDB profile after Firebase auth
router.get("/me", firebaseAuth, async (req, res) => {
  try {
    const { uid, email } = req.firebaseUser;

    // Find by firebaseUid first, then by email as fallback
    let user = await User.findOne({ firebaseUid: uid });
    if (!user) {
      user = await User.findOne({ email });
    }

    if (!user) {
      return res.status(404).json({ msg: "User profile not found", needsRegistration: true });
    }

    res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        subject: user.subject,
        authProvider: user.authProvider,
      },
    });
  } catch (err) {
    console.error("GET PROFILE ERROR:", err);
    res.status(500).json({ msg: "Server error" });
  }
});

// ---------------------- TEST ROUTE ----------------------
router.get("/test", (req, res) => {
  res.json({ msg: "Auth route working!" });
});

export default router;
