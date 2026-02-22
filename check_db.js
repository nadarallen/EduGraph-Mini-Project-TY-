import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, 'backend', '.env') });

async function checkSubmissions() {
    try {
        const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/edugraph';
        await mongoose.connect(uri);
        console.log('Connected to MongoDB');

        const Submission = mongoose.model('Submission', new mongoose.Schema({}, { strict: false }));
        const submissions = await Submission.find({}).sort({ submittedAt: -1 }).limit(10);

        console.log(`Total Submissions in DB: ${await Submission.countDocuments()}`);
        console.log('Last 10 Submissions:');
        submissions.forEach(s => {
            console.log(`- Student: ${s.studentId}, Topic: ${s.topicId || s.moduleId}, Score: ${s.score}, Date: ${s.submittedAt}`);
        });

        const users = await mongoose.connection.db.collection('users').find({}).limit(5).toArray();
        console.log('Existing Users (first 5):');
        users.forEach(u => console.log(` - ID: ${u._id}, Name: ${u.name}, Email: ${u.email}`));

        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

checkSubmissions();
