# Daymark — Personal To-Do App

A full-stack, multi-user personal task manager built for the **GetFly Technologies Personal To-Do App internship assignment (December 2026)**. The app uses React.js, Node.js/Express.js and MongoDB. Every task is owned by the authenticated user and ownership is checked by the API on every task operation.

## Features

- Register, sign in and sign out with individual accounts.
- Passwords hashed with bcrypt; signed JWT bearer authentication.
- Create, view, edit and delete tasks.
- Task title, description, Low/Medium/High priority and due date/time.
- Mark tasks complete and reopen them.
- Dashboard counts for total, pending, completed and overdue tasks; upcoming deadlines preview.
- Dedicated **Pending**, **Completed**, **Overdue**, and **Upcoming** task views.
- Search tasks by title or description, filter by status and priority (Low/Medium/High), and sort by due date, priority, or newest.
- View/update profile name and change password.
- Responsive UI for desktop, tablet and mobile.
- API security basics: Helmet headers, CORS allow-list, JSON body limit, request rate limiting, input validation and centralized error handling.
- Automated backend API integration test suite (`npm test`) covering auth, CRUD, validation, and strict cross-user ownership isolation.

## Screenshots

### Dashboard Overview
![Dashboard Overview](screenshots/dashboard-overview.png)

### Create / Edit Task Modal
![Create Task Modal](screenshots/task-modal.png)

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, Lucide icons, date-fns |
| Backend | Node.js (ES modules), Express.js |
| Database | MongoDB with Mongoose |
| Authentication | JWT + bcryptjs |

## Requirements

- Node.js 18.18+ (Node.js 20 LTS recommended)
- npm 9+
- MongoDB local service or MongoDB Atlas database

## Setup and run

### 1. Clone and install

```bash
git clone <your-github-repository-url>
cd getfly-todo
npm run install:all
```

Alternatively install packages individually:

```bash
npm install
cd server && npm install
cd ../client && npm install
```

### 2. Configure backend environment

Create `server/.env` by copying `server/.env.example` and set values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/getfly_todo
JWT_SECRET=use_a_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

For MongoDB Atlas, replace `MONGODB_URI` with your own Atlas connection string. Do not commit `.env`, credentials, database passwords, or JWT secrets. `.gitignore` excludes environment files.

### 3. Configure frontend (optional)

The frontend defaults to `http://localhost:5000/api`. To use a different API URL, create `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Start development servers

From the project root:

```bash
npm run dev
```

Frontend: http://localhost:5173  
Backend health check: http://localhost:5000/api/health

Or run each service in a separate terminal:

```bash
# Terminal 1
cd server
npm run dev

# Terminal 2
cd client
npm run dev
```

### 5. Automated API tests

Run the backend integration test suite (uses an isolated in-memory MongoDB engine via `mongodb-memory-server`, so no separate local database service is required to run tests):

```bash
npm test
```

### 6. Production frontend build

```bash
npm run build
```

The generated static frontend is in `client/dist`. Deploy the frontend and backend separately if desired, configure the deployed frontend URL in backend `CLIENT_URL`, and set the production API URL in frontend `VITE_API_URL`. Configure production secrets and MongoDB connection values in the hosting provider's environment settings.

## Application structure

```text
getfly-todo/
├── client/
│   ├── index.html
│   └── src/
│       ├── components/       # Protected route, task modal and task list
│       ├── context/          # Authentication state
│       ├── pages/            # Login, signup, dashboard, task views, profile
│       ├── services/         # Axios API client and auth header
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
├── server/
│   ├── src/
│   │   ├── config/           # MongoDB connection
│   │   ├── controllers/      # Authentication/profile and task logic
│   │   ├── middleware/       # JWT protection and error handling
│   │   ├── models/           # Mongoose User and Task schemas
│   │   ├── routes/           # REST API routes
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                # Automated API integration tests
│   └── .env.example
├── docs/                     # Interview notes and continuation handoff
├── screenshots/              # Verified UI screenshots
├── .gitignore
├── package.json
└── README.md
```

## API overview

All endpoints return JSON. Protected endpoints require `Authorization: Bearer <JWT>`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Authenticated | Get current profile |
| PATCH | `/api/auth/profile` | Authenticated | Update profile name |
| PATCH | `/api/auth/password` | Authenticated | Change password |
| GET | `/api/tasks` | Authenticated | List only current user's tasks; supports `search`, `status` (`pending`, `completed`, `overdue`, `upcoming`), `priority` query parameters |
| GET | `/api/tasks/:id` | Authenticated | Get a single owned task |
| POST | `/api/tasks` | Authenticated | Create task for current user |
| PATCH | `/api/tasks/:id` | Authenticated | Update owned task |
| PATCH | `/api/tasks/:id/toggle` | Authenticated | Complete/reopen owned task |
| DELETE | `/api/tasks/:id` | Authenticated | Delete owned task |

## How account privacy is enforced

1. Registration normalizes the email and hashes the password with bcrypt (12 salt rounds). The raw password is never stored.
2. Login verifies the password hash and issues a signed JWT. The token contains the user's identifier (`sub` claim).
3. The frontend attaches the token to protected API requests. The backend `protect` middleware verifies the signature and loads the account.
4. New tasks are created with `user: req.user._id`; the client cannot choose an owner.
5. Listing uses `Task.find({ user: req.user._id, ...filters })`.
6. Update uses `findOneAndUpdate({ _id: taskId, user: req.user._id }, ...)`; toggle first finds by both task ID and owner; delete uses `findOneAndDelete({ _id: taskId, user: req.user._id })`.
7. A task belonging to a different account returns `404 Task not found`. This avoids disclosing whether another user's task ID exists.

The ownership check is on the server/database query for every task operation. Frontend filtering is not treated as a security boundary. There is intentionally no admin role, sharing, or task assignment feature.

## Verification checklist

- [x] Register User A and User B with different email addresses.
- [x] Sign in as User A; create, edit, complete, reopen and delete a task.
- [x] Sign out and sign in as User B; verify User A's task is not listed.
- [x] While authenticated as User B, attempt API `GET/PATCH/DELETE /api/tasks/<User-A-task-id>` and `PATCH /api/tasks/<User-A-task-id>/toggle`; each returns 404 and leaves User A's task unchanged.
- [x] Verify search, pending/completed/overdue/upcoming views, priority filter, sorting, and due date/time.
- [x] Verify profile name update and password change.
- [x] Test invalid registration/login, short passwords, empty task title and invalid priority.
- [x] Run `npm test` and `npm run build` and verify the browser UI with zero console/network errors.

## Important notes / limitations

- Logout removes the JWT from browser local storage. The API uses stateless JWT authentication; password change does not maintain a server-side token denylist. The user should sign in again after changing their password.
- Local development requires a running MongoDB instance (local `mongod` or a MongoDB Atlas URI configured in `server/.env`). Automated tests (`npm test`) use `mongodb-memory-server` to run against a real MongoDB engine without external setup.
- Email verification, password reset email, refresh-token rotation, and cloud deployment are not part of the supplied assignment requirements and are not implemented.
- For production, use HTTPS, a strong unique JWT secret, a managed MongoDB deployment, restrictive CORS, monitoring, backups and a security review. Consider secure HttpOnly cookie-based sessions or refresh-token rotation for a hardened production deployment.

## GitHub submission

```bash
git init
git add .
git commit -m "Build secure personal task manager"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repository>.git
git push -u origin main
```

Check that the repository is public or otherwise accessible to the reviewer. Confirm that no `.env` file or real secret appears in the GitHub repository. Submit the repository link, not just a ZIP or screenshots.
