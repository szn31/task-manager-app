const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri) throw new Error('MongoDB connection string is missing. Set MONGO_URI in backend/.env');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  return mongoose.connection;
}

module.exports = connectDB;
