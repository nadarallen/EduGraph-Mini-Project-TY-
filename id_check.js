import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config({ path: './backend/.env' });
async function check() {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/edugraph');
    const users = await mongoose.connection.db.collection('users').find({}).toArray();
    console.log('User IDs:');
    users.forEach(u => console.log(`- ${u._id} (length: ${u._id.toString().length}, type: ${typeof u._id})`));
    const subs = await mongoose.connection.db.collection('submissions').find({}).toArray();
    console.log('Submission StudentIds:');
    subs.forEach(s => console.log(`- ${s.studentId} (length: ${s.studentId.toString().length}, type: ${typeof s.studentId})`));
    process.exit(0);
}
check();
