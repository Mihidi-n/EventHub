const mongoose = require('mongoose');
const env = require('./env');

async function connectDB(retries = 10) {
  for (let i = 1; i <= retries; i++) {
    try {
      await mongoose.connect(env.mongoUri);
      console.log('[db] MongoDB connected');
      return;
    } catch (err) {
      console.error(`[db] connection failed (${i}/${retries}): ${err.message}`);
      await new Promise((r) => setTimeout(r, 3000)); // the DB container may still be starting
    }
  }
  throw new Error('Could not connect to MongoDB');
}
module.exports = connectDB;
