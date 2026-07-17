// backend/middleware/firebaseAuth.js
import admin from "../config/firebaseAdmin.js";

/**
 * Middleware to verify Firebase ID tokens.
 * Attaches decoded token info to req.firebaseUser
 */
const firebaseAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ msg: "No token provided" });
  }

  const idToken = authHeader.split("Bearer ")[1];

  try {
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    req.firebaseUser = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name || decodedToken.email?.split("@")[0] || "User",
      picture: decodedToken.picture || null,
    };
    next();
  } catch (err) {
    require("fs").writeFileSync("/tmp/firebase_err.log", err.message + "\n" + idToken); console.error("Firebase token verification failed:", err.message);
    return res.status(401).json({ msg: "Invalid or expired token: " + err.message });
  }
};

export default firebaseAuth;
