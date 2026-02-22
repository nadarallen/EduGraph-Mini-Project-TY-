import mongoose from "mongoose";

const studentTestRecordSchema = new mongoose.Schema({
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
    testType: {
        type: String,
        enum: ["MCQ", "Descriptive", "Coding"],
        required: true
    },
    score: {
        type: Number,
        required: true
    },
    totalMarks: {
        type: Number,
        required: true
    },
    percentage: {
        type: Number,
        required: true
    },
    btlLevelAtAttempt: {
        type: Number,
        required: true
    },
    correctStreak: {
        type: Number,
        default: 0
    },
    attemptedAt: {
        type: Date,
        default: Date.now
    }
});

const StudentTestRecord = mongoose.model("StudentTestRecord", studentTestRecordSchema, "student_test_records");
export default StudentTestRecord;
