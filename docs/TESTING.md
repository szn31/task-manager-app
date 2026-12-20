# Testing results

All results below were produced by running the commands in this repository against a real MongoDB instance (MongoDB 4.0.3, local) – nothing is mocked.

## 1. Backend API integration tests (`cd backend && npm test`)

Tool: Node's built-in test runner + `supertest`. Each run uses an isolated database (`MONGO_URI_TEST`) that is dropped afterwards.

**Summary: 19 tests, 19 passed, 0 failed.**

| # | Test | Result |
|---|---|---|
| 1 | registers a new user and returns a JWT (no password leaked) | Pass |
| 2 | rejects duplicate email with 409 | Pass |
| 3 | rejects invalid signup input (bad email, weak password, missing name) | Pass |
| 4 | logs in with correct credentials | Pass |
| 5 | rejects wrong password with 401 | Pass |
| 6 | GET /api/auth/me returns the current user with a valid token | Pass |
| 7 | 401 without a token | Pass |
| 8 | 401 with a malformed token | Pass |
| 9 | 401 TOKEN_EXPIRED with an expired token | Pass |
| 10 | creates a task | Pass |
| 11 | rejects a task with an empty title or bad date (validation) | Pass |
| 12 | lists tasks | Pass |
| 13 | gets a single task | Pass |
| 14 | edits a task with PUT | Pass |
| 15 | marks a task complete with PATCH and persists it | Pass |
| 16 | another user cannot read, edit or delete this user's task | Pass |
| 17 | returns 400 for an invalid task id | Pass |
| 18 | deletes a task, then it is gone (404) | Pass |
| 19 | malformed JSON body returns 400, unknown route returns 404 | Pass |

## 2. Browser end-to-end tests (`cd e2e && npm test`)

Tool: puppeteer-core with headless Chromium driving the React app through the Vite dev server and the Express API.

**Summary: 20 tests, 20 passed, 0 failed.**

| # | Scenario | Result |
|---|---|---|
| 1 | Unauthenticated visit to / redirects to /login | Pass |
| 2 | Login form validation (empty submit shows errors) | Pass |
| 3 | Login with unknown account shows server error | Pass |
| 4 | Signup validation errors are displayed | Pass |
| 5 | Signup with valid data creates account and opens dashboard | Pass |
| 6 | Add-task form validation (empty title blocked client-side) | Pass |
| 7 | Create 3 tasks via the form; they render on the dashboard | Pass |
| 8 | Requests to /api/tasks carry "Authorization: Bearer <jwt>" | Pass |
| 9 | Mark a task completed (PATCH) and see status change | Pass |
| 10 | Completed status persists after a full page reload (database) | Pass |
| 11 | Edit a task (PUT) title and description | Pass |
| 12 | Filter: Completed shows only completed tasks | Pass |
| 13 | Delete FAILS (server 500): task stays in the UI + error shown | Pass |
| 14 | Delete SUCCEEDS: task removed only after server confirms; gone after reload | Pass |
| 15 | Network failure on load shows error state; "Try again" recovers | Pass |
| 16 | Loading skeleton is shown while tasks are fetched | Pass |
| 17 | Responsive layouts (tablet 768px, mobile 390px) | Pass |
| 18 | Expired JWT: redirected to /login with "session expired" notice | Pass |
| 19 | Log in with the created account, then log out | Pass |
| 20 | After logout, /  redirects to /login (route protected) | Pass |

Screenshots captured during this run are in [`docs/screenshots`](screenshots).

## 3. Requirement coverage

| Requirement | Verified by |
|---|---|
| User registration | Backend #1–3, E2E #4–5 |
| Login / wrong credentials | Backend #4–5, E2E #3, #19 |
| Protected routes | Backend #7–9, E2E #1, #20 |
| Bearer token attached | E2E #8 (every `/api/tasks` request inspected) |
| Task creation / retrieval | Backend #10, #12–13, E2E #7 |
| Task editing / completion | Backend #14–15, E2E #9–11 |
| Deletion only after server success | E2E #13 (forced 500 keeps the task), #14 |
| Validation | Backend #3, #11, E2E #2, #4, #6 |
| API error handling | Backend (400/401/404/409, malformed JSON), E2E #13, #15 |
| Expired token | Backend `TOKEN_EXPIRED`, E2E #18 |
| Loading skeleton, network error | E2E #15–16 |
| Responsive layout | E2E #17 (no horizontal overflow at 390 px) |

## 4. Limitations

* Tests ran on MongoDB 4.0.3 (the version available in the build environment); the code uses Mongoose 7, which also supports current MongoDB/Atlas versions, but those were not part of this run.
* Browser tests used one browser engine (Chromium). Firefox/Safari were not tested.
* No automated accessibility audit was run; the UI uses semantic HTML, labelled inputs, `aria-*` attributes, focus management in dialogs and visible focus outlines, which should be confirmed with a screen reader before production use.
