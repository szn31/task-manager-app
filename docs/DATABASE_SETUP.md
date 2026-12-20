# Database configuration guide

The app stores data in two MongoDB collections: **users** (name, unique email, bcrypt password hash) and **tasks** (title, description, dueDate, isCompleted, owner `user`). You can use a local MongoDB or MongoDB Atlas.

## Option A – MongoDB Atlas (cloud, free tier)

1. Create an account at <https://www.mongodb.com/atlas> and create a free **M0** cluster.
2. **Database Access → Add New Database User**: choose a username and a strong password (avoid `@ : / ?` in the password or URL-encode it).
3. **Network Access → Add IP Address**: add your current IP (or `0.0.0.0/0` for testing only).
4. **Connect → Drivers**: copy the connection string and put it in `backend/.env`:
   ```
   MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/taskmanager?retryWrites=true&w=majority
   ```
   `taskmanager` is the database name; MongoDB creates it on first write.

## Option B – Local MongoDB

1. Install MongoDB Community Edition: <https://www.mongodb.com/docs/manual/installation/>
2. Start it (`mongod`, or the `MongoDB` service on Windows / `brew services start mongodb-community` on macOS / `sudo systemctl start mongod` on Linux).
3. In `backend/.env`:
   ```
   MONGO_URI=mongodb://127.0.0.1:27017/taskmanager
   ```

## JWT secret

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Paste the output as `JWT_SECRET` in `backend/.env`. The server refuses to start if the secret is missing or shorter than 16 characters. Never commit `.env` (it is in `.gitignore`); share only `.env.example`.

## Initialise the database

```bash
cd backend
npm install
npm run init-db
```

`init-db` connects, creates the `users` and `tasks` collections and their indexes (unique `email`, indexed `user`), prints them, and inserts **no data**. Example of a successful run (recorded from this project):

```
Connected to database "taskmanager_e2e"
Collections: tasks, users
User indexes: _id_, email_1
Task indexes: _id_, user_1
Database initialised.
```

(The database name printed is whatever your `MONGO_URI` points to.)

## Verify the connection

```bash
npm run dev
# MongoDB connected
# API running on http://localhost:5000
```

Inspect the data with MongoDB Compass or `mongosh`:

```js
use taskmanager
db.users.find({}, { password: 0 })
db.tasks.find()
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| `MongoDB connection string is missing` | `backend/.env` does not exist or `MONGO_URI` is empty |
| `ECONNREFUSED 127.0.0.1:27017` | Local MongoDB is not running |
| `Server selection timed out` (Atlas) | Your IP is not on the Atlas Network Access list |
| `bad auth` | Wrong database-user password (URL-encode special characters) |
| `JWT_SECRET is missing or too short` | Set a long random `JWT_SECRET` |
