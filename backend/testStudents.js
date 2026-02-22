// Test script to check if we can fetch students from the database
import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./models/User.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

async function testStudentFetch() {
    try {
        console.log("Connecting to MongoDB...");
        await mongoose.connect(MONGO_URI);
        console.log("✅ Connected to MongoDB");

        // Fetch all users
        const allUsers = await User.find({});
        console.log(`\n📊 Total users in database: ${allUsers.length}`);

        // Fetch only students
        const students = await User.find({ role: "student" }).select("-password");
        console.log(`👨‍🎓 Total students: ${students.length}\n`);

        if (students.length > 0) {
            console.log("Student details:");
            students.forEach((student, index) => {
                console.log(`${index + 1}. Name: ${student.name}`);
                console.log(`   Email: ${student.email}`);
                console.log(`   Subject: ${student.subject || "N/A"}`);
                console.log(`   Role: ${student.role}\n`);
            });
        } else {
            console.log("⚠️ No students found in the database");
            console.log("\nAll users:");
            allUsers.forEach((user, index) => {
                console.log(`${index + 1}. Name: ${user.name}, Email: ${user.email}, Role: ${user.role}`);
            });
        }

        await mongoose.connection.close();
        console.log("\n✅ Database connection closed");
    } catch (err) {
        console.error("❌ Error:", err.message);
        process.exit(1);
    }
}

testStudentFetch();
