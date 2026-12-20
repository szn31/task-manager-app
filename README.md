# TaskFlow – Full-Stack Task Manager

A task management web application with JWT authentication.

* **Frontend:** React 18 + Vite + React Router (`/frontend`)
* **Backend:** Node.js + Express REST API (`/backend`)
* **Database:** MongoDB via Mongoose
* **Auth:** JSON Web Tokens (`Authorization: Bearer <token>`), passwords hashed with bcrypt

> **GitHub repository:** `https://github.com/<your-username>/<your-repo>` ← replace after you push (see [docs/GITHUB_UPLOAD.md](docs/GITHUB_UPLOAD.md))

## Features

| Area | What is implemented |
|---|---|
| Authentication | Signup & login pages, JWT issued by the API, token attached as a Bearer header on every protected request, protected dashboard route (redirects to `/login`), logout, automatic logout + notice when the token expires |
| Tasks (CRUD) | Create (accessible modal form), list/view (title, description, due date, status), edit (`PUT`), complete/uncomplete (`PATCH`), delete (`DELETE`). A task is removed from the UI **only after** the server confirms deletion |
| UX | Responsive card grid (desktop / tablet / mobile), completed vs pending colour + badge + strike-through, overdue highlighting, status filters, summary counters, light & dark theme |
| Loading & errors | Skeleton loaders, button spinners, toast notifications, inline field validation, server-error banners, network-failure state with *Try again* |
| Security | bcrypt (cost 12), `helmet`, CORS allow-list, request validation (`express-validator`), auth rate-limiting, per-user data isolation, secrets only via environment variables |

## Project structure

```
task-manager/
├── backend/
│   ├── src/
│   │   ├── config/        env.js, db.js
│   │   ├── controllers/   authController.js, taskController.js
│   │   ├── middleware/    auth.js (JWT), validate.js, error.js
│   │   ├── models/        User.js, Task.js
│   │   ├── routes/        auth.js, tasks.js
│   │   ├── app.js         Express app (exported for tests)
│   │   └── server.js      DB connect + listen
│   ├── scripts/initDb.js  creates collections & indexes
│   ├── tests/api.test.js  19 integration tests (node:test + supertest)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js          fetch wrapper, Bearer header, 401 handling
│   │   ├── context/               AuthContext, ToastContext
│   │   ├── components/            ProtectedRoute, Navbar, TaskCard, TaskForm, Modal, ConfirmDialog, TaskSkeleton
│   │   ├── pages/                 Login, Signup, Dashboard
│   │   ├── utils/dates.js
│   │   ├── App.jsx, main.jsx, styles.css
│   ├── .env.example
│   └── package.json
├── docs/                  DATABASE_SETUP.md, GITHUB_UPLOAD.md, TESTING.md, screenshots/
├── .gitignore
└── README.md
```

## Prerequisites

* [Node.js](https://nodejs.org/) 18 or newer (`node -v`)
* MongoDB – either a local install or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (see [docs/DATABASE_SETUP.md](docs/DATABASE_SETUP.md))

## Quick start

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

Open `backend/.env` and set `MONGO_URI` and a strong `JWT_SECRET`
(generate one with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`).

```bash
npm run init-db             # creates collections + indexes (optional but recommended)
npm run dev                 # API on http://localhost:5000  (use `npm start` in production)
```

Check it: <http://localhost:5000/api/health> → `{"status":"ok"}`

### 2. Frontend (new terminal)

```bash
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

In development Vite proxies `/api/*` to `http://localhost:5000`, so no extra configuration is needed.
Open <http://localhost:5173>, create an account and start adding tasks.

### 3. Production build

```bash
cd frontend
echo "VITE_API_URL=https://your-api.example.com/api" > .env.production
npm run build               # static files in frontend/dist
```

Set `CLIENT_ORIGIN` in the backend's environment to your deployed frontend URL.

## Environment variables

**backend/.env** (see `backend/.env.example`)

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `MONGO_URI_TEST` | Separate database used only by `npm test` (it is **dropped** after tests) |
| `JWT_SECRET` | Secret used to sign/verify tokens (min. 16 chars; use 64+ random bytes) |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `1h`, `7d` |
| `CLIENT_ORIGIN` | Allowed CORS origin(s), comma separated |

**frontend/.env** (optional): `VITE_API_URL` – API base URL when it is not served from the same origin.

## REST API

All task routes require `Authorization: Bearer <token>`. Errors return `{ "message": "...", "code": "...", "details": { field: "..." } }`.

| Method | Endpoint | Body | Success |
|---|---|---|---|
| POST | `/api/auth/signup` | `name, email, password` | `201 { token, user }` |
| POST | `/api/auth/login` | `email, password` | `200 { token, user }` |
| GET | `/api/auth/me` | – | `200 { user }` |
| GET | `/api/tasks` | – | `200 { tasks }` |
| POST | `/api/tasks` | `title*, description, dueDate, isCompleted` | `201 { task }` |
| GET | `/api/tasks/:id` | – | `200 { task }` |
| PUT | `/api/tasks/:id` | `title, description, dueDate, isCompleted` | `200 { task }` |
| PATCH | `/api/tasks/:id/complete` | `isCompleted` (boolean; omitted = toggle) | `200 { task }` |
| DELETE | `/api/tasks/:id` | – | `200 { message, id }` |

Status codes used: `400` validation, `401` missing/invalid/expired token or bad credentials (`code`: `NO_TOKEN`, `TOKEN_INVALID`, `TOKEN_EXPIRED`, `BAD_CREDENTIALS`), `404` not found (also returned for another user's task), `409` duplicate email.

## Testing

```bash
cd backend && npm test
```

Runs 19 integration tests against a real MongoDB (`MONGO_URI_TEST`). Details and recorded results: [docs/TESTING.md](docs/TESTING.md).

## Security notes

* **Token storage.** The JWT is held in memory (React state + API client) and mirrored to `sessionStorage` so a refresh does not log the user out; it disappears when the tab closes. This is simple and immune to CSRF, but readable by injected scripts (XSS). React escapes all rendered text and the app renders no raw HTML, which limits that risk. For stricter setups, switch to an HttpOnly, `SameSite` cookie issued by the API.
* Never commit `.env`. Use different secrets per environment and rotate them if exposed.
* Serve the API and the frontend over HTTPS in production.
* Compatibility note: the backend uses Mongoose 7, which supports both older and current MongoDB servers (3.6+ up to 7.x).

## License

MIT
