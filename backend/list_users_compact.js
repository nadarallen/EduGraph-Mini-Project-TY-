import mongoose from 'mongoose';
import User from './models/User.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/edugraph';

async function listUsers() {
    try {
        await mongoose.connect(uri);
        const users = await User.find({}, 'email role');
        console.log('---USERS---');
        users.forEach(u => console.log(`${u.email}:${u.role}`));
        console.log('-----------');
    } catch (err) {
        console.log('ERROR:', err.message);
    } finally {
        await mongoose.connection.close();
    }
}

listUsers();
