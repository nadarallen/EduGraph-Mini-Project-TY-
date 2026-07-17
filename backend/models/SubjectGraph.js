import mongoose from "mongoose";

const subjectGraphSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, unique: true },
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    isLocked: { type: Boolean, default: false },
    generatedGraphJSON: { type: Array, default: [] }
  },
  { timestamps: true }
);

const SubjectGraph = mongoose.models.SubjectGraph || mongoose.model("SubjectGraph", subjectGraphSchema, "subject_graphs");
export default SubjectGraph;
