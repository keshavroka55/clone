import { Router } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import prisma from "../../prisma.js";
import { config } from "../../config/config.js";

const router = Router();
const env = process.env;
const APP = "grocerystore://login";
const fail = (res, app) => res.redirect(app ? `${APP}?error=google` : `${config.CLIENT_URL}/login?error=google`);
const sha = (v) => crypto.createHash("sha256").update(v).digest("hex");
const cookie = { httpOnly: true, sameSite: "lax", secure: config.NODE_ENV === "production" };

router.get("/google", (req, res) => {
  if (!env.GOOGLE_CLIENT_ID) return fail(res);
  const { challenge } = req.query;
  const c = /^[a-f0-9]{64}$/.test(challenge || "") ? challenge : null;
  // signed state carries the app challenge, so no cookie is needed for mobile
  const state = jwt.sign({ n: crypto.randomBytes(8).toString("hex"), c }, config.JWT_SECRET + ":state", { expiresIn: 600 });
  if (!c) res.cookie("g_state", state, { ...cookie, maxAge: 600000 }); // web flow only
  res.redirect("https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: env.GOOGLE_CALLBACK_URL,
    response_type: "code", scope: "openid email profile", state,
  }));
});

router.get("/google/callback", async (req, res) => {
  let c = null;
  try {
    const { code, state } = req.query;
    if (!code || !state) return fail(res);
    c = jwt.verify(String(state), config.JWT_SECRET + ":state").c;
    if (!c && state !== req.cookies.g_state) return fail(res);
    res.clearCookie("g_state");
    const t = await (await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", body: new URLSearchParams({
        code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: env.GOOGLE_CALLBACK_URL, grant_type: "authorization_code"
      })
    })).json();
    const p = jwt.decode(t.id_token);
    if (!p?.email_verified) return fail(res, c);
    let user = await prisma.user.findUnique({ where: { googleId: p.sub } });
    if (!user) {
      user = await prisma.user.upsert({
        where: { email: p.email },
        update: { googleId: p.sub, password: null },
        create: { email: p.email, name: p.name || p.email, googleId: p.sub }
      });
    }
    if (c) {
      const appCode = jwt.sign({ uid: user.id, c }, config.JWT_SECRET + ":app", { expiresIn: 60 });
      return res.redirect(`${APP}?code=${appCode}`);
    }
    const token = jwt.sign({ id: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRATION });
    res.cookie("token", token, { ...cookie, maxAge: 30 * 86400000 });
    res.redirect(`${config.CLIENT_URL}/login`);
  } catch (e) { console.error("Google sign-in:", e.message); fail(res, c); }
});

router.post("/google/exchange", async (req, res) => {
  try {
    const { code, verifier } = req.body || {};
    const { uid, c } = jwt.verify(code, config.JWT_SECRET + ":app");
    if (sha(String(verifier)) !== c) throw new Error("verifier mismatch");
    const user = await prisma.user.findUniqueOrThrow({ where: { id: uid } });
    res.json({ token: jwt.sign({ id: user.id, role: user.role }, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRATION }) });
  } catch {
    res.status(400).json({ message: "Google sign-in expired, try again" });
  }
});

const last = new Map(); // one reset mail per address per minute
router.post("/forgot-password", async (req, res) => {
  const email = String(req.body?.email || "").trim();
  res.json({ message: "If the email exists, a reset link has been sent" });
  if (!email || Date.now() - (last.get(email) || 0) < 60000) return;
  last.set(email, Date.now());
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return;
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.user.update({ where: { id: user.id }, data: { resetTokenHash: sha(token), resetTokenExpiry: new Date(Date.now() + 1800000) } });
    await nodemailer.createTransport({ service: "gmail", auth: { user: env.EMAIL_USER, pass: env.EMAIL_PASS } })
      .sendMail({
        from: env.EMAIL_USER, to: email, subject: "Reset your password",
        text: `Open this link within 30 minutes:\n${config.CLIENT_URL}/reset-password?token=${token}`
      });
  } catch (e) { console.error("Reset mail:", e.message); }
});

router.post("/reset-password", async (req, res) => {
  const { token, password } = req.body || {};
  if (!token || String(password || "").length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
  const { count } = await prisma.user.updateMany({
    where: { resetTokenHash: sha(String(token)), resetTokenExpiry: { gt: new Date() } },
    data: { password: await bcrypt.hash(String(password), 10), resetTokenHash: null, resetTokenExpiry: null }
  });
  if (!count) return res.status(400).json({ message: "Link is invalid or expired" });
  res.json({ message: "Password changed" });
});

export default router;
