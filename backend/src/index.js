import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { sequelize } from "./db.js";
import { store } from "./store.js";
import { authRouter, requireAuth } from "./auth.js";
import "./models.js";

const app = express();
const PORT = Number(process.env.PORT || 4000);
const STATUSES = ["present", "absent", "late"];

const corsOrigin = (process.env.CORS_ORIGIN || "*").trim();
const origin =
  corsOrigin === "*"
    ? "*"
    : corsOrigin
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);

app.use(cors({ origin, credentials: origin !== "*" }));
app.use(express.json());
app.use(cookieParser());

// Wrap async handlers so rejected promises reach the error middleware.
const route = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

app.get(
  "/api/health",
  route(async (_req, res) => {
    await sequelize.authenticate();
    res.json({ ok: true });
  })
);

app.use("/api/auth", authRouter);

app.get(
  "/api/employees",
  requireAuth,
  route(async (_req, res) => {
    res.json(await store.listEmployees());
  })
);

app.post(
  "/api/employees",
  requireAuth,
  route(async (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!name) {
      return res.status(400).json({ error: "Name is required" });
    }
    if (name.length > 80) {
      return res.status(400).json({ error: "Name is too long" });
    }
    res.status(201).json(await store.addEmployee(name));
  })
);

app.delete(
  "/api/employees/:id",
  requireAuth,
  route(async (req, res) => {
    const removed = await store.removeEmployee(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: "Employee not found" });
    }
    res.status(204).end();
  })
);

app.get(
  "/api/attendance",
  requireAuth,
  route(async (req, res) => {
    const date = req.query.date;
    if (!isDate(date)) {
      return res.status(400).json({ error: "date must be YYYY-MM-DD" });
    }
    res.json(await store.getDay(date));
  })
);

app.put(
  "/api/attendance",
  requireAuth,
  route(async (req, res) => {
    const { date, entries } = req.body ?? {};
    if (!isDate(date)) {
      return res.status(400).json({ error: "date must be YYYY-MM-DD" });
    }
    if (!Array.isArray(entries)) {
      return res.status(400).json({ error: "entries must be an array" });
    }
    const invalid = entries.find(
      (entry) =>
        !entry ||
        typeof entry.employeeId !== "string" ||
        !(entry.status === null || STATUSES.includes(entry.status))
    );
    if (invalid) {
      return res.status(400).json({ error: "Invalid entry" });
    }
    res.json(await store.saveDay(date, entries));
  })
);

function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err, _req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

async function start() {
  await sequelize.authenticate();
  await sequelize.sync();
  app.listen(PORT, () => {
    console.log(`Attendance API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
