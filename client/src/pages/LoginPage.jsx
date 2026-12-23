import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { usePrefs, setLang } from "../prefs";
import api from "../api/axiosInstance";
import { authService } from "../services/auth.service";
import { useAuth } from "../contexts/AuthContext";

const T = {
  en: { in: "Sign in", forgot: "Forgot password?", reset: "Set new password", send: "Send reset link", email: "Email", pass: "Password", google: "Continue with Google", create: "Create new account", back: "Back to sign in", sub: "Bills and khata for your business", gerr: "Google sign-in failed. Try again.", wait: "Please wait…" },
  ne: { in: "लग इन", forgot: "पासवर्ड बिर्सनुभयो?", reset: "नयाँ पासवर्ड राख्नुहोस्", send: "रिसेट लिङ्क पठाउनुहोस्", email: "इमेल", pass: "पासवर्ड", google: "Google बाट अगाडि बढ्नुहोस्", create: "नयाँ खाता खोल्नुहोस्", back: "लग इनमा फर्कनुहोस्", sub: "तपाईंको पसलको बिल र खाता", gerr: "Google बाट लग इन भएन। फेरि प्रयास गर्नुहोस्।", wait: "पर्खनुहोस्…" },
};
const field = "w-full h-12 rounded-xl border border-border bg-primary-light px-4 text-base text-text-primary";
const btn = "w-full h-12 rounded-xl font-semibold flex items-center justify-center";

export default function LoginPage() {
  const { pathname, search } = useLocation();
  const q = new URLSearchParams(search);
  const mode = pathname === "/forgot-password" ? "forgot" : pathname === "/reset-password" ? "reset" : "in";
  const { lang } = usePrefs();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const t = T[lang] || T.en;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      if (mode === "in") {
        const data = await authService.login({ email, password });
        setUser(data.user);
        navigate("/admin");
      } else {
        const body = mode === "forgot" ? { email } : { token: q.get("token"), password };
        const res = await api.post(`/auth/${mode}-password`, body);
        setMsg(res.data.message);
      }
    } catch (err) { setMsg(err.message); }
    setBusy(false);
  };
  const toggle = () => { const l = lang === "en" ? "ne" : "en"; setLang(l); };

  return (
    <main className="min-h-dvh flex flex-col bg-primary px-5 py-4">
      <button type="button" onClick={toggle} className="self-end h-11 px-3 text-text-secondary">{lang === "en" ? "नेपाली" : "English"}</button>
      <div className="m-auto w-full max-w-sm space-y-4">
        <header className="mb-6">
          <h1 className="text-3xl font-bold text-text-primary">{mode === "in" ? t.in : mode === "forgot" ? t.forgot : t.reset}</h1>
          <p className="text-text-secondary mt-1">{t.sub}</p>
        </header>
        {(msg || q.get("error")) && <p role="alert" className="rounded-xl border border-border p-3 text-sm text-text-primary">{msg || t.gerr}</p>}
        {mode === "in" && <>
          <a href={`${import.meta.env.VITE_API_BASE_URL || "/api"}/auth/google`} className={`${btn} bg-white text-gray-900 border border-gray-300`}>{t.google}</a>
          <hr className="border-border" />
        </>}
        <form onSubmit={submit} className="space-y-3">
          {mode !== "reset" && <input className={field} type="email" required autoComplete="email" aria-label={t.email} placeholder={t.email} value={email} onChange={(e) => setEmail(e.target.value)} />}
          {mode !== "forgot" && <input className={field} type="password" required minLength={6} aria-label={t.pass} placeholder={t.pass} value={password} onChange={(e) => setPassword(e.target.value)} />}
          {mode === "in" && <Link to="/forgot-password" className="block text-right text-sm text-accent py-1">{t.forgot}</Link>}
          <button disabled={busy} className={`${btn} bg-accent text-white disabled:opacity-50`}>{busy ? t.wait : mode === "in" ? t.in : mode === "forgot" ? t.send : t.reset}</button>
        </form>
        <Link to={mode === "in" ? "/register" : "/login"} className="block text-center text-accent py-2">{mode === "in" ? t.create : t.back}</Link>
      </div>
    </main>
  );
}
