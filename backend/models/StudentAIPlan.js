import mongoose from "mongoose";

const studentAIPlanSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    subject: {
        type: String,
        required: true
    },
    chapter: {
        type: String,
        required: true
    },
    weakAreas: [String],
    recommendedPractice: String,
    nextGoalBTL: Number,
    improvementSteps: [String],
    generatedAt: {
        type: Date,
        default: Date.now
    }
});

const StudentAIPlan = mongoose.model("StudentAIPlan", studentAIPlanSchema, "student_ai_plans");
export default StudentAIPlan;
