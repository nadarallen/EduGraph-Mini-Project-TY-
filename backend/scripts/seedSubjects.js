// backend/scripts/seedSubjects.js
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Subject from '../models/Subject.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const subjects = [
  { name: "Data Structures", code: "DS101", syllabusUploaded: true },
  { name: "Operating Systems", code: "OS102", syllabusUploaded: false },
  { name: "Algorithms", code: "AL103", syllabusUploaded: false },
  { name: "Computer Networks", code: "CN104", syllabusUploaded: false },
  { name: "Database Management", code: "DB105", syllabusUploaded: false }
];

const seed = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/edugraph';
    await mongoose.connect(mongoUri);
    console.log("Connected to MongoDB ✅");

    console.log("Clearing existing subjects...");
    await Subject.deleteMany({});

    console.log("Seeding new subjects...");
    await Subject.insertMany(subjects);

    console.log("Seeding complete! 🎉");
    console.log("Note: DS101 is the only 'Data Structures' subject that will be unlocked for Faculty.");
    
    mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Critical Seeding Error:", err);
    process.exit(1);
  }
};

seed();
