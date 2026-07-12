import { useNavigate } from "react-router-dom";
import { authApi, clearStoredToken } from "../api/auth";

export function ProfilePage({ user, onSignOut }) {
  const navigate = useNavigate();

  function handleSignOut() {
    clearStoredToken();
    onSignOut();
    navigate("/");
    authApi.logout().catch(() => null);
  }

  if (!user) {
    return (
      <main className="auth-shell">
        <section className="auth-panel">
          <div className="auth-card">
            <div className="loading-state">
              <div className="spinner" />
              <p>Loading profile...</p>
            </div>
          </div>
        </section>
      </main>
    );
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
          <div className="signed-in">
            <div className="signed-in__top">
              <div>
                <p className="eyebrow">You are signed in</p>
                <h2>{user.name || "Welcome back"}</h2>
              </div>
              <button className="ghost-button" type="button" onClick={handleSignOut}>
                Sign out
              </button>
            </div>

            <dl className="user-meta">
              <div>
                <dt>Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>User ID</dt>
                <dd>{user.id}</dd>
              </div>
              {user.created_at ? (
                <div>
                  <dt>Member since</dt>
                  <dd>{new Date(user.created_at).toLocaleDateString()}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </section>
    </main>
  );
}
