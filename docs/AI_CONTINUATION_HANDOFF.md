# AI Continuation Handoff — GetFly Personal To-Do App

This document is intended to let another AI assistant continue this exact project if the current assistant/session reaches a usage limit. Give the next AI this document and the complete project folder/repository. Do not ask it to restart from scratch.

---

## COPY-PASTE INSTRUCTION FOR THE NEXT AI

You are continuing an existing full-stack internship assignment. First inspect the entire repository and this handoff document. Preserve the existing architecture and assignment scope. Do not replace working code with a different stack or remove implemented features. Your task is to finish, run, debug and verify the existing app, then explain it to a final-year BE Computer Engineering student preparing for a fresher interview.

### Original assignment (must be followed exactly)

Build a Personal To-Do App for GetFly Technologies. Required stack: React.js frontend, Node.js + Express.js backend, MongoDB database. Required features: separate user registration/login/logout; each user can create, view, edit and delete their own tasks; task title, description, priority and due date/time; complete/reopen tasks; overview of pending, completed, overdue and upcoming tasks; search and filter; profile view/update; change password. Critical privacy requirement: enforce task ownership on the backend for every task operation. No admin login, no task sharing and no assigning tasks to other users. Submission requires GitHub repository, React frontend source, Node/Express backend source and README setup documentation.

### Current implementation

- Root folder: `getfly-todo/`
- Frontend: `client/` (React 18 + Vite + React Router + Axios + Lucide)
- Backend: `server/` (Express + Mongoose + JWT + bcrypt)
- Docs: `README.md`, `docs/INTERVIEW_PREPARATION.md`, this file
- Backend entry: `server/src/server.js`
- Express app: `server/src/app.js`
- Auth middleware: `server/src/middleware/auth.js`
- Task ownership logic: `server/src/controllers/taskController.js`
- Frontend API service: `client/src/services/api.js`
- Frontend app routes: `client/src/App.jsx`

Implemented: account registration/login; JWT auth; bcrypt password hashing; protected API; profile name update/password change; CRUD tasks; completion/reopen; priority and due date; search and priority/status query support in API; dashboard totals; pending/completed/upcoming pages; responsive UI; server-side task owner scoping; README and interview notes.

### Mandatory privacy audit

Inspect every task endpoint and verify:
- list query always starts with `{ user: req.user._id }`;
- create always assigns `user: req.user._id`, never trusts a client-supplied owner;
- update query includes both `{ _id: req.params.id, user: req.user._id }`;
- toggle lookup includes both task ID and owner;
- delete query includes both task ID and owner;
- attempts by User B to access User A's task return 404 and do not mutate data.
Do not weaken these conditions.

### Your required workflow

1. Inspect all files before editing. Compare against the assignment above.
2. Check Node/npm versions and install dependencies in root, `server`, and `client`.
3. Run frontend production build (`npm run build` from root).
4. Start MongoDB or use a valid MongoDB Atlas URI; configure `server/.env` from `server/.env.example`. Never commit `.env` or secrets.
5. Start backend and frontend. Check `/api/health`, browser console and server logs.
6. Fix all compile/runtime errors without changing required stack or scope.
7. Test registration/login/logout, task CRUD, complete/reopen, due dates/priorities, search, filters, profile and password change.
8. Test two-user privacy using two separate accounts, including direct API requests against another user's task ID.
9. Add meaningful automated tests if feasible, especially API cross-user isolation. Do not claim tests passed unless executed.
10. Update README with exact tested setup commands and any real limitations. Add screenshots only after actually running the UI.
11. Provide a final handover: what was changed, commands run, tests actually passed, any outstanding issue, GitHub push commands, and a beginner-friendly explanation of the architecture and key files.

### Run commands

```bash
npm run install:all
cp server/.env.example server/.env
# edit server/.env with MongoDB URI and a unique JWT secret
npm run dev
```

Frontend: `http://localhost:5173`  
Backend health: `http://localhost:5000/api/health`

Build: `npm run build`

### Environment variables

Backend: `PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET` (32+ characters), `JWT_EXPIRES_IN`, `CLIENT_URL`. Optional frontend: `VITE_API_URL`.

### Important guardrails

- Do not invent successful test results or claim the application works without running it.
- Do not expose or commit real secrets.
- Do not add admin, sharing, or task assignment features; those contradict the assignment.
- Do not trust client-side ownership or user IDs for authorization.
- Keep the UI professional, responsive and accessible.
- Explain code in a way a fresher can defend in a technical interview; do not merely provide memorised answers.
- If blocked by missing MongoDB/network/dependency access, state exactly what is blocked and give the user the next actionable command. Do not silently mark the app verified.

---

## Existing expected API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PATCH /api/auth/profile`
- `PATCH /api/auth/password`
- `GET /api/tasks?search=&status=&priority=`
- `POST /api/tasks`
- `PATCH /api/tasks/:id`
- `PATCH /api/tasks/:id/toggle`
- `DELETE /api/tasks/:id`

All `/api/tasks` endpoints require `Authorization: Bearer <JWT>`.
