# Project build status

## Implemented in source
- React/Vite frontend with login, registration, dashboard overview, pending/completed/overdue/upcoming task views, search, status/priority filtering, sorting, task modal, delete confirmation modal, profile editing, password change, and responsive styling.
- Express API with JWT authentication, bcrypt password hashing, Mongoose User/Task models, input validation, and centralized error handling.
- Owner-scoped task list/get/create/update/toggle/delete logic (`GET /api/tasks/:id` included).
- Automated backend API integration tests (`server/tests/api.test.js`) using Node test runner and `mongodb-memory-server`.
- README, interview preparation, and AI continuation handoff.

## Verification status
- Root, server, and client dependencies installed (`npm run install:all`).
- Backend API integration tests (`npm test`) passed all 6 test suites against a real MongoDB engine (`mongodb-memory-server`), including auth, task CRUD, filters, profile/password updates, unauthenticated rejection, and cross-user isolation.
- End-to-end browser verification passed across two accounts (User A and User B), validating registration, login, logout, task CRUD, views, filters, profile/password changes, and responsive mobile layout with zero console/network errors.
- Frontend production build (`npm run build`) succeeded cleanly (`vite build`).
- Note: When running `npm run dev` on your machine, make sure `server/.env` points to your running local MongoDB service (`mongod`) or your MongoDB Atlas URI.
