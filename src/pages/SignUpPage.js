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

function IconChevronDown() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 9l6 6 6-6"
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

export default function SignUpPage({ onSignIn, onSignUp }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedFirst || !trimmedLast) {
      setError("First and last name are required.");
      return;
    }
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== repeatPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!acceptTerms) {
      setError("Please accept the terms to continue.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: trimmedFirst,
          lastName: trimmedLast,
          email: trimmedEmail,
          password,
        }),
      });
      const data = await parseJsonResponse(res);
      if (!res.ok) {
        throw new Error(data.error || "Sign up failed");
      }
      if (onSignUp) {
        onSignUp(data.user);
      }
    } catch (err) {
      setError(err.message || "Sign up failed. Please try again.");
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
              <h2 className="signup-card__title">Sign Up</h2>
              <p className="signup-card__subtitle">Personal Health tracker App</p>
            </header>

            <form className="signup-form" onSubmit={handleSubmit} noValidate>
              {error ? (
                <p className="signup-form__error signup-field--full" role="alert">
                  {error}
                </p>
              ) : null}

              <div className="signup-form__name-row">
                <div className="signup-field">
                  <label className="signup-field__label" htmlFor="signup-first-name">
                    First Name
                  </label>
                  <input
                    id="signup-first-name"
                    className="signup-field__control"
                    type="text"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>

                <div className="signup-field">
                  <label className="signup-field__label" htmlFor="signup-last-name">
                    Last Name
                  </label>
                  <input
                    id="signup-last-name"
                    className="signup-field__control"
                    type="text"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="signup-field signup-field--full">
                <label className="signup-field__label" htmlFor="signup-email">
                  Email
                </label>
                <input
                  id="signup-email"
                  className="signup-field__control"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="signup-field signup-field--full">
                <label className="signup-field__label" htmlFor="signup-password">
                  Password
                </label>
                <div className="signup-field__password-wrap">
                  <input
                    id="signup-password"
                    className="signup-field__control signup-field__control--password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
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
                <p className="signup-field__hint">
                  Use 8 or more characters with a mix of letters, numbers &amp; symbols.
                </p>
              </div>

              <div className="signup-field signup-field--full">
                <label className="signup-field__label" htmlFor="signup-repeat">
                  Repeat Password
                </label>
                <input
                  id="signup-repeat"
                  className="signup-field__control"
                  type="password"
                  autoComplete="new-password"
                  value={repeatPassword}
                  onChange={(e) => setRepeatPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>

              <label className="signup-checkbox signup-field--full">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                />
                <span>
                  I accept the{" "}
                  <button type="button" className="signup-link">
                    Term
                  </button>
                </span>
              </label>

              <div className="signup-divider signup-field--full">
                <span>Or with</span>
              </div>

              <div className="signup-social signup-social--single signup-field--full">
                <button type="button" className="signup-social__btn">
                  <IconGoogle />
                  Sign Up with Google
                </button>
              </div>

              <button
                type="submit"
                className="signup-submit signup-field--full"
                disabled={loading}
              >
                {loading ? "Creating account…" : "Sign Up"}
              </button>

              <p className="signup-card__footer signup-field--full">
                Already have an account?{" "}
                <button type="button" className="signup-link" onClick={onSignIn}>
                  Sign In
                </button>
              </p>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
