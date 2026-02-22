import mongoose from "mongoose";

const studentChapterProgressSchema = new mongoose.Schema({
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
    currentBTLLevel: {
        type: Number,
        default: 1,
        min: 1,
        max: 4
    },
    totalTestsAttempted: {
        type: Number,
        default: 0
    },
    averageScore: {
        type: Number,
        default: 0
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    }
});

const StudentChapterProgress = mongoose.model("StudentChapterProgress", studentChapterProgressSchema, "student_chapter_progress");
export default StudentChapterProgress;
