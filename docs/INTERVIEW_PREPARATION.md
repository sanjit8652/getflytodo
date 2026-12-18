# GetFly Personal To-Do App — Interview Preparation

Use this after you have personally run and tested the application. Do not claim deployment, automated test coverage or production readiness unless you have completed those steps yourself.

## 1. 60-second project introduction

“I built Daymark, a multi-user personal task management application using React.js, Node.js, Express.js and MongoDB. Users can register and log in, manage tasks with descriptions, priorities and due dates, track pending/completed/overdue/upcoming work, and update their profile and password. The main security requirement was data isolation: every task is stored with its owner's MongoDB user ID, and every backend task query includes the authenticated user's ID. So privacy is enforced by the API and database query, not just by hiding tasks in React.”

## 2. Explain the architecture

- React renders the interface and uses React Router for page navigation.
- The authentication context keeps the current user/session available to the UI.
- Axios sends requests to Express and attaches the JWT bearer token.
- Express routes call controllers; the `protect` middleware verifies the token and resolves the current user.
- Mongoose models map users and tasks to MongoDB collections.
- The task controller scopes each read/write/delete query by both task ID (where relevant) and `req.user._id`.

Request flow:

```text
Browser (React)
   | Axios + Authorization: Bearer JWT
   v
Express route -> protect middleware -> JWT verify -> load User
   |
   v
Controller -> Mongoose query (always scoped to authenticated owner)
   |
   v
MongoDB -> JSON response -> React updates the screen
```

## 3. Important interview questions and answers

### Why React?
React uses reusable components and state-driven rendering. It helps separate the task list, task modal, navigation, profile and authentication UI into maintainable pieces.

### What is REST?
REST is an architectural style for resource-oriented APIs. This app uses HTTP methods consistently: GET to read, POST to create, PATCH to partially update, and DELETE to remove.

### What is middleware in Express?
Middleware runs during the request/response cycle. The `protect` middleware checks the bearer token, verifies it, finds the user and attaches that user to `req` before a protected controller runs.

### What is JWT?
A JSON Web Token is a signed token carrying claims. The server signs it after successful login; protected requests send it back. The backend verifies the signature and expiry before trusting its subject identifier. A JWT is signed, not encrypted, so secrets must never be placed in its payload.

### Why hash passwords? Why bcrypt?
Passwords should never be stored in plain text. bcrypt is a password-hashing function designed to be computationally expensive and uses a salt. This project hashes passwords before storage and compares the entered password against the stored hash at login.

### How do you prevent one user from accessing another user's tasks?
The token identifies the signed-in user. The server creates tasks with that user's ID. Every list query filters by `user: req.user._id`; update, toggle and delete require both `_id` and `user`. A guessed task ID alone is not enough to access a record. If it is not owned by the requester, the API returns 404.

### Why is frontend filtering insufficient for privacy?
A user can bypass the UI and call an API directly using browser tools or an HTTP client. Authorization must therefore be checked on the server for every operation.

### What is MongoDB / Mongoose?
MongoDB is a document-oriented NoSQL database. Mongoose is an ODM that provides schemas, validation, models and query helpers for Node.js applications.

### What is the relationship between User and Task?
A task stores a reference to its owner using a Mongoose ObjectId (`user`). One user can own many tasks. The server assigns this field from the authenticated session rather than accepting it from the request body.

### What is the difference between authentication and authorization?
Authentication answers “Who are you?” (validating the JWT and identifying the account). Authorization answers “Are you allowed to do this?” (checking that the task belongs to that account).

### How are overdue tasks determined?
A task is overdue when it is not completed, has a due date, and its due date is earlier than the current time. Completed tasks are not considered overdue.

### How would you improve this project?
Add automated API integration tests for cross-user access, refresh-token rotation or secure HttpOnly cookies, email verification and password reset, pagination, audit logging, structured request validation, accessibility testing, CI, deployment monitoring and rate limits tuned by endpoint.

## 4. Be ready to demonstrate

1. Register two separate accounts.
2. Create a task under the first account.
3. Sign out and sign into the second account; show that the task is absent.
4. Demonstrate the API ownership rule by requesting the first user's task ID while signed in as the second user; expect 404.
5. Show create/edit/delete, complete/reopen, search, due date, profile update and password change.
6. Explain `server/src/controllers/taskController.js`, especially the owner-scoped queries.

## 5. What you should understand before the interview

- JavaScript promises, async/await, modules, destructuring and array methods.
- React components, props, state, effects, context and routing.
- HTTP methods, status codes, JSON, REST APIs and CORS.
- Express routes, middleware, controllers and error handling.
- MongoDB documents, collections, ObjectIds, indexes and Mongoose schemas.
- JWT signing/verification, password hashing, authentication vs authorization.
- Git basics: status, add, commit, branch, remote, push and pull.

## 6. Honesty checklist

- Do not say that the app is deployed unless you deploy it.
- Do not say that automated tests passed unless you have written and run them.
- Do not say that MongoDB is connected until you run it with a valid database URI.
- Be able to explain every file you submit. Read the controllers, auth middleware and API service rather than memorising this document alone.
