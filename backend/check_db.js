const mongoose = require('mongoose');
require('dotenv').config({ path: './backend/.env' });

async function checkSubmissions() {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/edugraph');
        console.log('Connected to MongoDB');

        const Submission = mongoose.model('Submission', new mongoose.Schema({}, { strict: false }));
        const submissions = await Submission.find({}).sort({ submittedAt: -1 }).limit(5);

        console.log(`Total Submissions in DB: ${await Submission.countDocuments()}`);
        console.log('Last 5 Submissions:');
        submissions.forEach(s => {
            console.log(`- Student: ${s.studentId}, Topic: ${s.topicId || s.moduleId}, Score: ${s.score}, Date: ${s.submittedAt}`);
        });

        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

checkSubmissions();
