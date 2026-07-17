// backend/scripts/seedAdmin.js
// Seeds the hardcoded admin user into Firebase Auth + MongoDB.
// Run once:  node scripts/seedAdmin.js

import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import admin from "../config/firebaseAdmin.js";
import User from "../models/User.js";

dotenv.config();

const ADMIN_GRAPH_ID = "ADMIN6769";
const ADMIN_PASSWORD = "Balls@2014";
const ADMIN_EMAIL = `${ADMIN_GRAPH_ID}@graphedu.local`; // pseudo-email for Firebase

async function seedAdmin() {
  try {
    // 1. Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ MongoDB connected");

    // 2. Check if admin already exists in MongoDB
    const existingMongo = await User.findOne({ graphId: ADMIN_GRAPH_ID });
    if (existingMongo) {
      console.log("⚠️  Admin user already exists in MongoDB:", existingMongo.graphId);
      console.log("   Role:", existingMongo.role);

      // Ensure role is admin
      if (existingMongo.role !== "admin") {
        existingMongo.role = "admin";
        await existingMongo.save();
        console.log("   ✅ Updated role to 'admin'");
      }
    }

    // 3. Create or find Firebase user
    let firebaseUid;
    try {
      const fbUser = await admin.auth().getUserByEmail(ADMIN_EMAIL);
      firebaseUid = fbUser.uid;
      console.log("✅ Firebase user already exists, UID:", firebaseUid);
    } catch (fbErr) {
      if (fbErr.code === "auth/user-not-found") {
        const newFbUser = await admin.auth().createUser({
          email: ADMIN_EMAIL,
          password: ADMIN_PASSWORD,
          displayName: "Admin",
        });
        firebaseUid = newFbUser.uid;
        console.log("✅ Firebase user created, UID:", firebaseUid);
      } else {
        throw fbErr;
      }
    }

    // 4. Create MongoDB user if not exists
    if (!existingMongo) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, salt);

      const adminUser = await User.create({
        name: "Admin",
        email: ADMIN_EMAIL,
        password: hashedPassword,
        role: "admin",
        graphId: ADMIN_GRAPH_ID,
        firebaseUid: firebaseUid,
        authProvider: "email",
      });
      console.log("✅ Admin user created in MongoDB:", adminUser.graphId);
    } else if (!existingMongo.firebaseUid) {
      // Link Firebase UID if missing
      existingMongo.firebaseUid = firebaseUid;
      await existingMongo.save();
      console.log("✅ Linked Firebase UID to existing MongoDB admin");
    }

    console.log("\n🎉 Admin seeded successfully!");
    console.log("   Graph ID:", ADMIN_GRAPH_ID);
    console.log("   Password:", ADMIN_PASSWORD);
    console.log("   Login at: /login → enter Graph ID + password");
  } catch (err) {
    console.error("❌ Seed failed:", err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seedAdmin();
