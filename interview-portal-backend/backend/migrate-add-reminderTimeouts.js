require('dotenv').config(); // Load .env file
const mongoose = require('mongoose');
const Interview = require('./src/models/Interview'); // Path to src/models/Interview

// Use environment variable for connection
const MONGODB_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/interviewPortal';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('Connected to MongoDB');

    // Fetch and update all interviews
    const interviews = await Interview.find();
    console.log(`Found ${interviews.length} interviews to process`);

    for (const interview of interviews) {
      try {
        const updated = await Interview.findByIdAndUpdate(
          interview._id,
          { $set: { reminderTimeouts: [] } },
          { new: true, runValidators: true, upsert: false }
        );
        if (updated) {
          console.log(`Successfully updated interview ${interview._id} with reminderTimeouts`);
        } else {
          console.log(`Failed to update interview ${interview._id} - document not found or unchanged`);
        }
      } catch (err) {
        console.error(`Error updating interview ${interview._id}:`, err.message);
      }
    }

    console.log('Migration completed');
    mongoose.connection.close();
  })
  .catch(err => {
    console.error('Migration failed during connection or processing:', err);
    mongoose.connection.close();
  });