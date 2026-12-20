const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');

async function start() {
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    console.error('JWT_SECRET is missing or too short. Set a long random value in backend/.env');
    process.exit(1);
  }
  try {
    await connectDB(env.mongoUri);
    console.log('MongoDB connected');
    app.listen(env.port, () => console.log(`API running on http://localhost:${env.port}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
