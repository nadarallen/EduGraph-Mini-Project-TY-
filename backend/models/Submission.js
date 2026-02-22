import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema({
    studentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    testType: {
        type: String, // 'mcq', 'descriptive', 'coding'
        required: true
    },
    topicId: {
        type: String,
        required: true
    },
    score: {
        type: Number,
        required: true
    },
    totalQuestions: {
        type: Number,
        required: true
    },
    results: mongoose.Schema.Types.Mixed,
    weakTopics: [String],
    aiPlan: mongoose.Schema.Types.Mixed,
    predictions: mongoose.Schema.Types.Mixed,
    submittedAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

if (mongoose.models.Submission) {
    delete mongoose.models.Submission;
}

const Submission = mongoose.model('Submission', submissionSchema);

export default Submission;
