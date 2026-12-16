import { useState } from "react";
import "./SignUpPage.css";

function IconEye({ open }) {
  if (open) {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"
        />
        <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.75" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M6.7 6.7C4.6 8.1 3 10 2 12c0 0 3.5 7 10 7 1.8 0 3.4-.4 4.8-1.1M9.9 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a18.4 18.4 0 0 1-4.1 5.2"
      />
    </svg>
  );
}

function IconGoogle() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function parseJsonResponse(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export default function SignInPage({ onSignUp, onSignIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !password) {
      setError("Email and password are required.");
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok) {
        throw new Error(data.error || "Sign in failed");
      }
      if (onSignIn) {
        onSignIn(data.user);
      }
    } catch (err) {
      setError(err.message || "Sign in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="signup-page">
      <div className="signup-page__bg" aria-hidden />

      <div className="signup-page__layout">
        <section className="signup-page__card-wrap">
          <div className="signup-card">
            <header className="signup-card__header">
              <h2 className="signup-card__title">Sign In</h2>
              <p className="signup-card__subtitle">Personal Health tracker App</p>
            </header>

            <form className="signup-form" onSubmit={handleSubmit} noValidate>
              {error ? (
                <p className="signup-form__error signup-field--full" role="alert">
                  {error}
                </p>
              ) : null}

              <div className="signup-field signup-field--full">
                <label className="signup-field__label" htmlFor="signin-email">
                  Email
                </label>
                <input
                  id="signin-email"
                  className="signup-field__control"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="signup-field signup-field--full">
                <div className="signin-field__label-row">
                  <label className="signup-field__label" htmlFor="signin-password">
                    Password
                  </label>
                  <button type="button" className="signup-link signin-forgot">
                    Forgot Password?
                  </button>
                </div>
                <div className="signup-field__password-wrap">
                  <input
                    id="signin-password"
                    className="signup-field__control signup-field__control--password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="signup-field__toggle"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <IconEye open={showPassword} />
                  </button>
                </div>
              </div>

              <div className="signup-divider signup-field--full">
                <span>Or with</span>
              </div>

              <div className="signup-social signup-social--single signup-field--full">
                <button type="button" className="signup-social__btn">
                  <IconGoogle />
                  Sign In with Google
                </button>
              </div>

              <button
                type="submit"
                className="signup-submit signup-field--full"
                disabled={loading}
              >
                {loading ? "Signing in…" : "Sign In"}
              </button>

              <p className="signup-card__footer signup-field--full">
                Don&apos;t have an account?{" "}
                <button type="button" className="signup-link" onClick={onSignUp}>
                  Sign Up
                </button>
              </p>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
