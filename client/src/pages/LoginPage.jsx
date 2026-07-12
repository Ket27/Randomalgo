import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  authApi,
  clearStoredToken,
  getGoogleAuthUrl,
  setStoredToken,
} from "../api/auth";

const INITIAL_FORM = {
  name: "",
  email: "",
  password: "",
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="google-mark">
      <path
        fill="#FFC107"
        d="M43.6 20.7H42V20H24v8h11.3C33.9 32.6 29.4 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.3z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.4 4 24 4c-7.8 0-14.6 4.4-17.7 10.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.3 0 10.1-2 13.7-5.2l-6.3-5.2C29.3 35.2 26.8 36 24 36c-5.4 0-9.9-3.4-11.6-8.1l-6.6 5.1C8.8 39.7 15.7 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.7H42V20H24v8h11.3c-1 2.9-3 5.3-5.9 6.7l.1-.1 6.3 5.2C35.3 38.4 40 34 40 24c0-1.3-.1-2.4-.4-3.3z"
      />
    </svg>
  );
}

export function LoginPage({ onLoginSuccess }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();

  function updateField(event) {
    const { name, value } = event.target;
    if (notice) {
      setNotice("");
    }
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setNotice("");

    try {
      const payload = {
        email: form.email.trim(),
        password: form.password,
      };

      if (mode === "signup") {
        payload.name = form.name.trim() || undefined;
      }

      const response =
        mode === "signup"
          ? await authApi.signup(payload)
          : await authApi.login(payload);

      setStoredToken(response.token);
      setForm(INITIAL_FORM);
      setNotice(
        mode === "signup"
          ? "Account created. You are signed in."
          : "Welcome back. You are signed in."
      );
      onLoginSuccess(response.token, response.user);
      navigate("/questions");
    } catch (error) {
      setNotice(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function handleGoogleLogin() {
    window.location.href = getGoogleAuthUrl();
  }

  return (
    <main className="auth-shell">
      <section className="auth-hero">
        <div className="auth-hero__badge">Welcome to</div>
        <h1>Random Algo</h1>
        <p className="auth-hero__lede">
          Here you will find curated questions of DSA that can help you in your interview prep.
          <code>GET /me</code>.
        </p>

        <div className="feature-grid">
          <article className="feature-card">
            <strong>DSA Questions</strong>
          </article>
          <article className="feature-card">
            <strong>Random Question</strong>
          </article>
          <article className="feature-card">
            <strong>System Design</strong>
          </article>
          <article className="feature-card">
            <strong>Many More...</strong>
          </article>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              className={mode === "login" ? "tab active" : "tab"}
              onClick={() => {
                setMode("login");
                setNotice("");
              }}
            >
              Log in
            </button>
            <button
              type="button"
              className={mode === "signup" ? "tab active" : "tab"}
              onClick={() => {
                setMode("signup");
                setNotice("");
              }}
            >
              Sign up
            </button>
          </div>

          <div className="auth-card__header">
            <p className="eyebrow">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </p>
            <h2>{mode === "login" ? "Log in to continue" : "Start with a new account"}</h2>
            <p>
              Use your email/password or jump in with Google.
            </p>
          </div>

          <button
            type="button"
            className="google-button"
            onClick={handleGoogleLogin}
          >
            <GoogleMark />
            Continue with Google
          </button>

          <div className="divider">
            <span>or use email</span>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === "signup" ? (
              <label>
                Display name
                <input
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={updateField}
                  placeholder="Optional"
                  autoComplete="name"
                />
              </label>
            ) : null}

            <label>
              Email
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </label>

            <label>
              Password
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={updateField}
                placeholder="At least 8 characters"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={8}
                required
              />
            </label>

            <button className="primary-button" type="submit" disabled={loading}>
              {loading
                ? "Working..."
                : mode === "login"
                  ? "Log in"
                  : "Create account"}
            </button>
          </form>

          {notice ? (
            <div className="notice" aria-live="polite">
              {notice}
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}
