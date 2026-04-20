# RBAC Employee Management

Full-stack employee management system with role-based access control (RBAC) where Super Admin, Admin, and Manager have different permissions over users and tasks. RBAC groups permissions into roles instead of assigning them per user, which makes access control easier to manage as the app grows.[web:9]

## Features

- Super Admin: manage all users and all tasks (create, assign, update, delete, activate/deactivate, change roles)
- Admin: manage managers/employees and all tasks in the system
- Manager: manage assigned employees and own-created tasks
- Cookies-based auth with protected routes and APIs
- Responsive dashboard UI

## Tech Stack

- Backend: Node.js, Express, MongoDB/Mongoose, JWT, RBAC middleware
- Frontend: Next.js (TypeScript), React, Tailwind CSS, Redux, React Query
- Auth: JWT stored in cookies (access + refresh tokens)

## Getting Started

### Backend

```bash
cd backend
cp .env.example .env   # fill in Mongo URI, JWT secrets, client URL, etc.
npm install
npm run dev
```

### Frontend

```bash
cd frontend
cp .env.local.example .env.local   # set NEXT_PUBLIC_API_URL
npm install
npm run dev
```

Then open `http://localhost:3000` and log in with a seeded Super Admin account to start managing users and tasks.
