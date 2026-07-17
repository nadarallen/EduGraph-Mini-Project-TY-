// backend/models/user.js
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"] },
    email: { type: String, required: [true, "Email is required"], unique: true },
    password: { type: String, required: false }, // Optional — Google users won't have one
    subject: { type: String },
    role: { type: String, required: [true, "Role is required"] },
    graphId: { type: String, unique: true, sparse: true },
    firebaseUid: { type: String, unique: true, sparse: true }, // Links to Firebase Auth
    authProvider: {
      type: String,
      enum: ["email", "google"],
      default: "email",
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.models.User || mongoose.model("User", userSchema, "users");
export default User;