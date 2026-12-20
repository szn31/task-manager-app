# Browser end-to-end tests

Drives the real UI (headless Chromium) against the real API and MongoDB.

1. Start MongoDB, the backend (`npm run dev` in /backend) and the frontend (`npm run dev` in /frontend).
2. Run, using the **same** `JWT_SECRET` as the backend (used to forge an *expired* token for one test):

```bash
cd e2e && npm install
JWT_SECRET=<your backend secret> npm test
```

Screenshots are written to `../docs/screenshots/`. Use a throw-away database (e.g. `MONGO_URI=.../taskmanager_e2e`) because the test creates a user and tasks.
