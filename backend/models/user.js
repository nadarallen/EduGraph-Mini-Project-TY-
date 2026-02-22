import mongoose from "mongoose"; const userSchema = new mongoose.Schema({ name: { type: String, required: [true, "Name is required"] }, email: { type: String, required: [true, "Email is required"], unique: true }, password: { type: String, required: [true, "Password is required"] }, subject: { type: String }, role: { type: String, required: [true, "Role is required"] } }, {
  timestamps: true
});
const User = mongoose.models.User || mongoose.model("User", userSchema, "users"); export default User;