import mongoose from 'mongoose';
const uri = 'mongodb://localhost:27017/edugraph';
console.log('Connecting to:', uri);
mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 })
    .then(() => {
        console.log('✅ SUCCESS: MongoDB is connected!');
        process.exit(0);
    })
    .catch(err => {
        console.error('❌ FAILURE:', err.message);
        process.exit(1);
    });
