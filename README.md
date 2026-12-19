# Attendance Tracker

A simple attendance tracker: Next.js frontend, Express + Sequelize backend, Postgres in Docker.

## Features

- **Landing page** (`/`): public home page with Sign in / Create account.
- **Accounts**: register, log in, log out. Sessions are httpOnly cookies backed by the database; passwords are hashed with bcrypt.
- **Protected dashboard** (`/dashboard`): pick a date, mark each employee Present / Late / Absent (or leave unmarked), see live totals, save the day. Requires login.
- **Protected employees page** (`/employees`): add and remove employees. Requires login.
- **Fixtures**: `npm run seed` creates a demo account, sample employees, and two weeks of attendance.
- **Backend**: Express REST API with Sequelize ORM (Postgres by default, SQLite optional for local dev) and configurable CORS.
- **Docker**: only the frontend is published. The browser calls `/api/*` on the frontend, which proxies it over the internal Compose network to the backend; the backend talks to Postgres — nothing else is exposed.

> Note: the employee roster and attendance data are shared by all accounts (simple single-roster app). Accounts gate access; they don't have separate rosters.

## Project layout

```
backend/            Express + Sequelize API (port 4000, internal)
  src/db.js         Sequelize instance from env vars
  src/models.js     Employee, AttendanceRecord, User, Session models
  src/auth.js       auth routes, session cookies, requireAuth
  src/store.js      data access
  src/index.js      routes, CORS, error handling
  src/seed.js       fixtures (demo user, employees, attendance)
frontend/           Next.js App Router UI (port 3000, public)
  app/page.js       public landing page
  app/login/        sign-in page
  app/register/     create-account page
  app/(app)/dashboard/   protected daily attendance
  app/(app)/employees/   protected employee management
  components/nav.js     nav with auth-aware links + logout
  middleware.js         redirects logged-out users away from protected pages
  app/api/[...path]/route.js  runtime proxy for /api/* -> BACKEND_URL
docker-compose.yml  db + backend + frontend
.env.example        DB / CORS / port settings to copy to .env
```

## Environment variables

Copy `.env.example` to `.env` and adjust:

| Variable | Default | Description |
| --- | --- | --- |
| `DB_DIALECT` | `postgres` | `postgres`, `mysql`, or `sqlite` |
| `DB_HOST` | `db` (Compose) / `localhost` | DB host (`db` is set automatically in Compose) |
| `DB_PORT` | `5432` | DB port |
| `DB_NAME` | `attendance` | database name |
| `DB_USER` | `attendance` | database user |
| `DB_PASSWORD` | `attendance` | database password |
| `DB_SSL` | `false` | enable SSL for managed DBs |
| `DB_STORAGE` | `./data/attendance.sqlite` | file path when `DB_DIALECT=sqlite` |
| `CORS_ORIGIN` | `*` | allowed origin(s), comma-separated, or `*` |
| `COOKIE_SECURE` | `true` in production | force the session cookie's `Secure` flag on/off |
| `BACKEND_URL` | `http://backend:4000` in Compose / `http://localhost:4000` locally | backend URL the frontend proxies `/api/*` to (runtime env) |
| `FRONTEND_PORT` | `3000` | public port on the host (Compose) |

Seed overrides: `SEED_NAME`, `SEED_EMAIL`, `SEED_PASSWORD` (defaults: `Demo User`, `demo@example.com`, `demo1234`).

Tables (`employees`, `attendance_records`, `users`, `sessions`) are created automatically on startup with `sequelize.sync()`.

## Fixtures (seed data)

```bash
# local / Docker (one-off)
cd backend && npm run seed
docker compose exec backend npm run seed
```

Creates (idempotently) the demo account **demo@example.com / demo1234**, 6 sample employees, and attendance records for the last two weeks (weekdays only). Safe to re-run.

## API

| Method | Path | Body / Query | Auth | Description |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | – | – | health check (also pings DB) |
| POST | `/api/auth/register` | `{ "name", "email", "password" }` (password ≥ 8 chars) | – | create account + start session |
| POST | `/api/auth/login` | `{ "email", "password" }` | – | start session |
| POST | `/api/auth/logout` | – | – | end session |
| GET | `/api/auth/me` | – | yes | current user |
| GET | `/api/employees` | – | yes | list employees |
| POST | `/api/employees` | `{ "name": "Alice" }` | yes | add employee |
| DELETE | `/api/employees/:id` | – | yes | remove employee (cascades their records) |
| GET | `/api/attendance` | `?date=YYYY-MM-DD` | yes | roster with statuses for that date |
| PUT | `/api/attendance` | `{ "date": "YYYY-MM-DD", "entries": [{ "employeeId": "...", "status": "present\|late\|absent\|null" }] }` | yes | save attendance |

"Auth: yes" endpoints require the `sid` session cookie and return `401` without a valid session.

## Run with Docker

```bash
cp .env.example .env   # set DB_PASSWORD etc.
docker compose up --build -d
```

Open http://localhost:3000. Postgres data persists in the `attendance-db` volume.

Traffic flow (internal only):

```
browser -> frontend:3000 -> backend:4000 -> db:5432
```

The backend has no published ports; it is reachable only on the Compose network via `http://backend:4000` (`BACKEND_URL`).

Both Dockerfiles are built from the **repo root** as context (`dockerfile: backend/Dockerfile`, `dockerfile: frontend/Dockerfile`).

## Deploy: frontend on Vercel, backend on Render

**Backend (Render — Docker Web Service)**
- Leave the root/build-context directory as the repo root. Dockerfile Path: `backend/Dockerfile`.
- Environment: `DB_DIALECT=postgres`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL` (`true` for Render's external URL, usually `false` for the internal one), `CORS_ORIGIN` (optional here since the browser never calls the backend directly; `*` or your Vercel URL works). `PORT` is provided by Render automatically.
- Copy the public URL, e.g. `https://your-backend.onrender.com`.

**Frontend (Vercel — Next.js)**
- Root directory: `frontend`, framework preset: Next.js.
- Environment variable (Project → Settings → Environment Variables, Production + Preview):

  | Name | Value |
  | --- | --- |
  | `BACKEND_URL` | `https://your-backend.onrender.com` |

- Redeploy after adding/changing the variable.
- For local development create `frontend/.env.local` with `BACKEND_URL=http://localhost:4000` (see `frontend/.env.example`).

`BACKEND_URL` is a **server-side** variable read at runtime by the `/api/*` proxy route (`frontend/app/api/[...path]/route.js`); it does not need a `NEXT_PUBLIC_` prefix and changing it in Vercel only requires a redeploy, not a code change. Trailing `/` or `/api` in the value is stripped automatically.

```
browser -> vercel-frontend  (same-origin /api/*)  ->  render-backend  ->  database
```

The browser only ever talks to the frontend origin, so the backend does not need to be publicly callable from the browser and CORS is not involved.

**Accounts & fixtures in production**
- No extra env vars are needed: new tables (`users`, `sessions`) are created automatically on backend startup, and the session cookie is forwarded through the Vercel proxy (httpOnly, `Secure`, `SameSite=Lax`).
- Either create an account on the deployed `/register` page, or seed fixtures from the Render backend shell:

  ```bash
  npm run seed
  ```

  That creates **demo@example.com / demo1234** plus sample employees and two weeks of attendance (change with `SEED_EMAIL` / `SEED_PASSWORD`).

## Run locally (without Docker)

With Postgres running locally:

```bash
# terminal 1
cd backend
DB_DIALECT=postgres DB_HOST=localhost DB_PORT=5432 DB_NAME=attendance DB_USER=attendance DB_PASSWORD=attendance npm install && npm start

# terminal 2
cd frontend && npm install && npm run dev
```

Quick local start without Postgres (uses SQLite):

```bash
cd backend && DB_DIALECT=sqlite DB_STORAGE=./data/attendance.sqlite npm start
```
# hatchdev_task
