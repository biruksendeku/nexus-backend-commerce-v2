"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/components/session-provider";
import {
  CheckIcon,
  ShieldIcon,
  SparkIcon,
  UserIcon,
} from "@/components/icons";
import { Alert, Field } from "@/components/ui";
import { apiFetch, getErrorMessage } from "@/lib/client";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, refresh } = useSession();
  const [form, setForm] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function update(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const data = await apiFetch("/api/auth/login", {
        method: "POST",
        body: form,
      });

      await refresh();
      router.push(data?.redirect || "/");
      router.refresh();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  if (!loading && user) {
    return (
      <div className="container auth-layout">
        <div className="auth-aside">
          <div className="eyebrow">Already signed in</div>
          <h1>You are good to go.</h1>
          <p>
            Your session is active. Head to your account to review orders,
            update your profile, or manage security settings.
          </p>
        </div>
        <div className="auth-card">
          <h2>Welcome back, {user.name?.split(" ")[0]}</h2>
          <p>You are currently signed in as {user.email}.</p>
          <div className="stack-sm">
            <Link href="/" className="btn btn-primary btn-block">
              Continue shopping
            </Link>
            <Link href="/account" className="btn btn-secondary btn-block">
              Open my account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container auth-layout">
      <div className="auth-aside">
        <div className="eyebrow">
          <SparkIcon size={14} /> Welcome back
        </div>
        <h1>Your cart and orders are waiting.</h1>
        <p>
          Sign in with the email you used to register, or continue with Google.
          Verified accounts keep carts, wishlists, and order history in sync.
        </p>

        <div className="auth-points">
          <div className="auth-point">
            <span className="auth-point-icon">
              <ShieldIcon size={16} />
            </span>
            <span>
              Server-side sessions with an HTTP-only cookie keep your account
              secure.
            </span>
          </div>
          <div className="auth-point">
            <span className="auth-point-icon">
              <CheckIcon size={16} />
            </span>
            <span>
              Orders, payment status, and delivery progress are always available
              in your account.
            </span>
          </div>
          <div className="auth-point">
            <span className="auth-point-icon">
              <UserIcon size={16} />
            </span>
            <span>
              Update your profile, change your password, or manage marketing
              preferences at any time.
            </span>
          </div>
        </div>
      </div>

      <div className="auth-card">
        <h2>Log in</h2>
        <p>Use your email and password to access your account.</p>

        {error ? (
          <Alert type="error" onDismiss={() => setError("")}>
            {error}
          </Alert>
        ) : null}

        <form className="form" onSubmit={handleSubmit}>
          <Field label="Email address" htmlFor="login-email">
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={update("email")}
              required
            />
          </Field>

          <Field
            label="Password"
            htmlFor="login-password"
            hint="Passwords are case-sensitive."
          >
            <input
              id="login-password"
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={form.password}
              onChange={update("password")}
              required
            />
          </Field>

          <div className="spread">
            <Link href="/forgot-password" className="text-link">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={submitting}
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="form-divider">or</div>

        <a href="/api/auth/google" className="btn btn-secondary btn-block">
          Continue with Google
        </a>

        <div className="auth-footer">
          New to Nexus? <Link href="/register">Create an account</Link>
        </div>
      </div>
    </div>
  );
}
