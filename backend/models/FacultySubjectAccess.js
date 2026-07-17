import mongoose from "mongoose";

const facultySubjectAccessSchema = new mongoose.Schema(
  {
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

// Ensure a faculty member can only have one request/access per subject
facultySubjectAccessSchema.index({ facultyId: 1, subjectId: 1 }, { unique: true });

const FacultySubjectAccess = mongoose.models.FacultySubjectAccess || mongoose.model("FacultySubjectAccess", facultySubjectAccessSchema, "faculty_subject_accesses");
export default FacultySubjectAccess;
