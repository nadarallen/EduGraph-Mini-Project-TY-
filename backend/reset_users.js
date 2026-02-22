import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/edugraph';

async function resetUsers() {
    try {
        await mongoose.connect(uri);
        console.log('Connected to MongoDB');

        // Remove existing test users if they exist
        await User.deleteOne({ email: 'teststudent@gmail.com' });
        await User.deleteOne({ email: 'testfaculty@gmail.com' });

        const salt = await bcrypt.genSalt(10);
        const password = await bcrypt.hash('password123', salt);

        // Create student
        await User.create({
            name: 'Test Student',
            email: 'teststudent@gmail.com',
            password: password,
            role: 'student',
            subject: 'Data Structures'
        });
        console.log('✅ Created student: teststudent@gmail.com / password123');

        // Create faculty
        await User.create({
            name: 'Test Faculty',
            email: 'testfaculty@gmail.com',
            password: password,
            role: 'faculty',
            subject: 'Data Structures'
        });
        console.log('✅ Created faculty: testfaculty@gmail.com / password123');

    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        await mongoose.connection.close();
    }
}

resetUsers();
