// backend/config/firebaseAdmin.js
import admin from "firebase-admin";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Resolve service account path relative to the backend directory (parent of config/)
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

if (!serviceAccountPath) {
  console.warn("⚠️  FIREBASE_SERVICE_ACCOUNT_PATH not set in .env — Firebase Auth will not work");
} else {
  try {
    // Resolve relative to the backend root (one level up from config/)
    const absolutePath = resolve(__dirname, "..", serviceAccountPath);
    console.log("📂 Loading Firebase service account from:", absolutePath);

    const raw = readFileSync(absolutePath, "utf8");
    const serviceAccount = JSON.parse(raw);

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    console.log("🔥 Firebase Admin initialized ✅");
  } catch (err) {
    console.error("❌ Failed to initialize Firebase Admin:", err.message);
    console.error("   Full error:", err);
  }
}

export default admin;
