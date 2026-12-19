import crypto from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import { Session, User } from "./models.js";

const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOKIE_NAME = "sid";
const BCRYPT_ROUNDS = 10;

const wrap = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const isProduction = process.env.NODE_ENV === "production";
const secureCookie = process.env.COOKIE_SECURE
  ? ["1", "true", "yes", "on"].includes(process.env.COOKIE_SECURE.toLowerCase())
  : isProduction;

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie,
    path: "/",
    maxAge: SESSION_MS,
  };
}

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
});

async function createSession(user) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_MS);
  await Session.create({ token, userId: user.id, expiresAt });
  return token;
}

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const session = await Session.findOne({
      where: { token },
      include: { model: User },
    });

    if (!session || session.expiresAt.getTime() <= Date.now()) {
      if (session) await session.destroy();
      res.clearCookie(COOKIE_NAME, { path: "/" });
      return res.status(401).json({ error: "Not authenticated" });
    }

    req.user = session.User;
    req.session = session;
    next();
  } catch (err) {
    next(err);
  }
}

export const authRouter = Router();

authRouter.post(
  "/register",
  wrap(async (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name) return res.status(400).json({ error: "Name is required" });
    if (name.length > 80) return res.status(400).json({ error: "Name is too long" });
    if (!EMAIL_RE.test(email) || email.length > 160) {
      return res.status(400).json({ error: "A valid email is required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: "Email is already registered" });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    let user;
    try {
      user = await User.create({ name, email, passwordHash });
    } catch (err) {
      if (err.name === "SequelizeUniqueConstraintError") {
        return res.status(409).json({ error: "Email is already registered" });
      }
      throw err;
    }

    const token = await createSession(user);
    res.cookie(COOKIE_NAME, token, cookieOptions());
    res.status(201).json(publicUser(user));
  })
);

authRouter.post(
  "/login",
  wrap(async (req, res) => {
    const email =
      typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    const user = email ? await User.findOne({ where: { email } }) : null;
    const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Housekeeping: drop expired sessions, then issue a fresh one.
    await Session.destroy({
      where: { userId: user.id, expiresAt: { [Op.lt]: new Date() } },
    });
    const token = await createSession(user);
    res.cookie(COOKIE_NAME, token, cookieOptions());
    res.json(publicUser(user));
  })
);

authRouter.post(
  "/logout",
  wrap(async (req, res) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (token) {
      await Session.destroy({ where: { token } });
    }
    res.clearCookie(COOKIE_NAME, { path: "/" });
    res.status(204).end();
  })
);

authRouter.get("/me", requireAuth, (req, res) => {
  res.json(publicUser(req.user));
});
