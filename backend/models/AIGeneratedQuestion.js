import mongoose from "mongoose";

const aiGeneratedQuestionSchema = new mongoose.Schema({
    subjectId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject",
        default: null
    },
    testId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Test",
        default: null
    },
    subject: {
        type: String,
        required: true,
        default: "Data Structures"
    },
    chapter: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ["MCQ", "Descriptive", "Coding"],
        required: true
    },
    btlLevel: {
        type: Number,
        min: 1,
        max: 4,
        required: true
    },
    questionText: {
        type: String,
        required: true
    },
    options: {
        type: [String],
        // Only for MCQ
        default: undefined
    },
    correctAnswer: {
        type: String,
        // Only for MCQ
        default: undefined
    },
    expectedKeyPoints: {
        type: [String],
        // Only for Descriptive
        default: undefined
    },
    constraints: {
        type: String,
        // Only for Coding
        default: undefined
    },
    testCases: [{
        input: String,
        output: String
    }],
    marks: {
        type: Number,
        required: true,
        default: 10
    },
    generatedBy: {
        type: String,
        default: "AI"
    },
    status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
    },
    lockedForTest: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const AIGeneratedQuestion = mongoose.model("AIGeneratedQuestion", aiGeneratedQuestionSchema, "ai_generated_questions");

export default AIGeneratedQuestion;
