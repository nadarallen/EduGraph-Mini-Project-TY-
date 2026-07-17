import mongoose from "mongoose";

const testSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    chapter: { type: String, required: true }, // or moduleId
    type: { type: String, enum: ["MCQ", "Theory", "Coding"], required: true },
    status: { type: String, enum: ["Draft", "Scheduled", "Completed"], default: "Draft" },
    timing: {
      start: { type: Date },
      end: { type: Date },
      durationMinutes: { type: Number, default: 20 },
      bufferMinutes: { type: Number, default: 15 }
    },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

// Ensure only one test of a specific type per module
testSchema.index({ subjectId: 1, chapter: 1, type: 1 }, { unique: true });

const Test = mongoose.models.Test || mongoose.model("Test", testSchema, "tests");
export default Test;
