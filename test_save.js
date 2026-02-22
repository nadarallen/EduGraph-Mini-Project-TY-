import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Submission from './backend/models/Submission.js';

dotenv.config({ path: './backend/.env' });

async function testSave() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        const testSub = new Submission({
            studentId: new mongoose.Types.ObjectId(), // Valid ObjectId
            testType: 'mcq',
            topicId: 'ds-intro',
            score: 5,
            totalQuestions: 10,
            results: [{
                questionId: 'q1',
                questionText: 'Test?',
                userAnswer: 'Yes',
                correctAnswer: 'Yes',
                status: 'Correct'
            }],
            weakTopics: [],
            aiPlan: []
        });

        await testSub.save();
        console.log('Test submission saved successfully! ✅');

        await Submission.deleteOne({ _id: testSub._id });
        console.log('Test submission cleaned up.');

        process.exit(0);
    } catch (err) {
        console.error('Test save failed! ❌');
        console.error(err);
        process.exit(1);
    }
}

testSave();
