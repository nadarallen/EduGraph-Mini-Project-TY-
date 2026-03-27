// backend/scripts/migrateUsersToFirebase.js
//
// One-time migration script to create Firebase Auth users for all existing
// MongoDB users and link them via firebaseUid.
//
// Usage: node scripts/migrateUsersToFirebase.js
//
// NOTE: Existing users will need to use "Forgot Password" on their first
// Firebase login, since bcrypt hashes cannot be transferred to Firebase.

import mongoose from "mongoose";
import dotenv from "dotenv";
import admin from "../config/firebaseAdmin.js";
import User from "../models/User.js";
import crypto from "crypto";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ MONGO_URI not found in .env");
  process.exit(1);
}

async function migrate() {
  console.log("🔄 Connecting to MongoDB...");
  await mongoose.connect(MONGO_URI);
  console.log("✅ Connected to MongoDB");

  const users = await User.find({ firebaseUid: { $exists: false } });
  console.log(`📋 Found ${users.length} users without Firebase UID`);

  let success = 0;
  let skipped = 0;
  let failed = 0;

  for (const user of users) {
    try {
      // Check if user already exists in Firebase
      let firebaseUser;
      try {
        firebaseUser = await admin.auth().getUserByEmail(user.email);
        console.log(`  ⏩ ${user.email} already exists in Firebase, linking...`);
      } catch (err) {
        if (err.code === "auth/user-not-found") {
          // Create new Firebase user with random password
          const tempPassword = crypto.randomBytes(16).toString("hex");
          firebaseUser = await admin.auth().createUser({
            email: user.email,
            displayName: user.name,
            password: tempPassword,
            emailVerified: false,
          });
          console.log(`  ✅ Created Firebase user for ${user.email}`);
        } else {
          throw err;
        }
      }

      // Link Firebase UID to MongoDB user
      user.firebaseUid = firebaseUser.uid;
      user.authProvider = "email";
      await user.save();
      success++;

    } catch (err) {
      console.error(`  ❌ Failed for ${user.email}: ${err.message}`);
      failed++;
    }
  }

  console.log("\n========== MIGRATION SUMMARY ==========");
  console.log(`✅ Successfully migrated: ${success}`);
  console.log(`⏩ Skipped (already linked): ${skipped}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📋 Total processed: ${users.length}`);
  console.log("========================================");
  console.log("\n⚠️  Migrated users will need to use 'Forgot Password' on first login.");

  await mongoose.disconnect();
  process.exit(0);
}

migrate().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
