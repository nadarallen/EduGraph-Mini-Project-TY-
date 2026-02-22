import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config({ path: './backend/.env' });

async function check() {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/edugraph');
    const users = await mongoose.connection.db.collection('users').find({}).sort({ createdAt: -1 }).limit(5).toArray();
    console.log('Recent Users:');
    users.forEach(u => console.log(`- ID: ${u._id}, Name: ${u.name}`));

    const subs = await mongoose.connection.db.collection('submissions').find({}).sort({ submittedAt: -1 }).limit(5).toArray();
    console.log('Recent Submissions:');
    subs.forEach(s => console.log(`- StudentId: ${s.studentId}, Topic: ${s.topicId}, Date: ${s.submittedAt}`));
    process.exit(0);
}
check();
