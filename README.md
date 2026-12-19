# Attendance Tracker

A simple attendance tracker: Next.js frontend, Express + Sequelize backend, Postgres in Docker.

## Features

- **Daily attendance** (`/`): pick a date, mark each employee Present / Late / Absent (or leave unmarked), see live totals, save the day.
- **Employees** (`/employees`): add and remove employees.
- **Backend**: Express REST API with Sequelize ORM (Postgres by default, SQLite optional for local dev) and configurable CORS.
- **Docker**: only the frontend is published. The browser calls `/api/*` on the frontend, Next.js rewrites proxy it over the internal Compose network to the backend, and the backend talks to Postgres — nothing else is exposed.

## Project layout

```
backend/            Express + Sequelize API (port 4000, internal)
  src/db.js         Sequelize instance from env vars
  src/models.js     Employee + AttendanceRecord models
  src/store.js      data access
  src/index.js      routes, CORS, error handling
frontend/           Next.js App Router UI (port 3000, public)
  app/page.js       daily attendance
  app/employees/    employee management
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
| `BACKEND_URL` | `http://backend:4000` in Compose / `http://localhost:4000` locally | backend URL the frontend proxies `/api/*` to (runtime env) |
| `FRONTEND_PORT` | `3000` | public port on the host (Compose) |

Tables are created automatically on startup with `sequelize.sync()`.

## API

| Method | Path | Body / Query | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | – | health check (also pings DB) |
| GET | `/api/employees` | – | list employees |
| POST | `/api/employees` | `{ "name": "Alice" }` | add employee |
| DELETE | `/api/employees/:id` | – | remove employee (cascades their records) |
| GET | `/api/attendance` | `?date=YYYY-MM-DD` | roster with statuses for that date |
| PUT | `/api/attendance` | `{ "date": "YYYY-MM-DD", "entries": [{ "employeeId": "...", "status": "present\|late\|absent\|null" }] }` | save attendance |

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
