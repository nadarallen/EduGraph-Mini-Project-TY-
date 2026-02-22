import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { join } from 'path';

dotenv.config({ path: './backend/.env' });

async function checkSubmissions() {
    try {
        const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/edugraph';
        await mongoose.connect(uri);
        console.log('Connected to MongoDB');

        const Submission = mongoose.model('Submission', new mongoose.Schema({
            studentId: mongoose.Schema.Types.ObjectId,
            topicId: String,
            score: Number,
            submittedAt: Date
        }, { strict: false }));

        const submissions = await Submission.find({}).sort({ submittedAt: -1 });

        console.log(`Total Submissions: ${submissions.length}`);

        for (const s of submissions) {
            const user = await mongoose.connection.db.collection('users').findOne({ _id: s.studentId });
            console.log(`- User: ${user ? user.name : s.studentId} (${s.studentId}), Topic: ${s.topicId}, Score: ${s.score}, Date: ${s.submittedAt}`);
        }

        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

checkSubmissions();
