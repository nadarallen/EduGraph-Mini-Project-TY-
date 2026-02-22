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

async function resetRaj() {
    try {
        await mongoose.connect(uri);
        console.log('Connected to MongoDB');

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('123456', salt);

        const result = await User.updateOne(
            { email: 'raj@gmail.com' },
            { $set: { password: hashedPassword } }
        );

        if (result.matchedCount > 0) {
            console.log('✅ Successfully reset password for raj@gmail.com to: 123456');
        } else {
            console.log('❌ User raj@gmail.com not found');
        }

    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        await mongoose.connection.close();
    }
}

resetRaj();
