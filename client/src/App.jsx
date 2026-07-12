import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import {
  authApi,
  clearStoredToken,
  consumeOAuthHash,
  getStoredToken,
  setStoredToken,
} from "./api/auth";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import QuestionPage from "./pages/QuestionPage";

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [booting, setBooting] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const { token: oauthToken, error } = consumeOAuthHash();

      if (error) {
        setNotice(
          error === "oauth_failed"
            ? "Google sign-in did not complete. Please try again."
            : `Google sign-in error: ${error}`
        );
      }

      const storedToken = oauthToken || getStoredToken();

      try {
        const response = await authApi.me(storedToken || undefined);
        if (cancelled) return;
        setToken(storedToken || null);
        setUser(response.user);
        if (storedToken) {
          setStoredToken(storedToken);
        }
        setNotice("Session restored successfully.");
      } catch {
        if (cancelled) return;

        if (storedToken) {
          try {
            const cookieResponse = await authApi.me();
            if (cancelled) return;
            clearStoredToken();
            setToken(null);
            setUser(cookieResponse.user);
            setNotice("Session restored from your cookie.");
            return;
          } catch {
            if (cancelled) return;
          }
        }

        clearStoredToken();
        setToken(null);
        setUser(null);
        if (storedToken) {
          setNotice("Your session expired. Please sign in again.");
        }
      } finally {
        if (!cancelled) setBooting(false);
      }
    }

    bootstrap();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoginSuccess = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
  };

  const handleSignOut = () => {
    setToken(null);
    setUser(null);
    setNotice("You have been signed out.");
  };

  if (booting) {
    return (
      <main className="auth-shell">
        <section className="auth-panel">
          <div className="auth-card">
            <div className="loading-state">
              <div className="spinner" />
              <p>Checking your session...</p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<LoginPage onLoginSuccess={handleLoginSuccess} />}
      />
      <Route
        path="/profile"
        element={<ProfilePage user={user} onSignOut={handleSignOut} />}
      />
      <Route 
        path="/questions"
        element={<QuestionPage/>}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
