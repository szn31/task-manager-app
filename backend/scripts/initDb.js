// Creates the collections and indexes. Safe to run multiple times. Inserts no data.
const env = require('../src/config/env');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Task = require('../src/models/Task');

(async () => {
  try {
    const conn = await connectDB(env.mongoUri);
    await User.init();
    await Task.init();
    await User.syncIndexes();
    await Task.syncIndexes();
    const names = (await conn.db.listCollections().toArray()).map((c) => c.name);
    console.log(`Connected to database "${conn.name}"`);
    console.log('Collections:', names.join(', '));
    console.log('User indexes:', Object.keys((await User.collection.indexInformation())).join(', '));
    console.log('Task indexes:', Object.keys((await Task.collection.indexInformation())).join(', '));
    console.log('Database initialised.');
    await conn.close();
  } catch (err) {
    console.error('Database initialisation failed:', err.message);
    process.exit(1);
  }
})();
