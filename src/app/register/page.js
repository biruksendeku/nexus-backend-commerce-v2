"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSession } from "@/components/session-provider";
import {
  CheckIcon,
  ShieldIcon,
  SparkIcon,
  TruckIcon,
} from "@/components/icons";
import { Alert, Field } from "@/components/ui";
import { apiFetch, getErrorMessage } from "@/lib/client";

const initialForm = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function RegisterPage() {
  const router = useRouter();
  const { refresh } = useSession();
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function update(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const data = await apiFetch("/api/auth/register", {
        method: "POST",
        body: form,
      });

      if (data?.redirect) {
        await refresh();
        router.push(data.redirect);
        router.refresh();
        return;
      }

      setSuccess(
        data?.message ||
          "Account created. Check your email to verify your account.",
      );
      setForm(initialForm);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container auth-layout">
      <div className="auth-aside">
        <div className="eyebrow">
          <SparkIcon size={14} /> Join Nexus
        </div>
        <h1>Create an account and start your collection.</h1>
        <p>
          Registration is quick. Verify your email, then browse the catalog,
          save favorites, and check out securely with Stripe.
        </p>

        <div className="auth-points">
          <div className="auth-point">
            <span className="auth-point-icon">
              <ShieldIcon size={16} />
            </span>
            <span>
              Passwords are hashed before they are stored, and sessions are
              managed server-side.
            </span>
          </div>
          <div className="auth-point">
            <span className="auth-point-icon">
              <TruckIcon size={16} />
            </span>
            <span>
              Follow every order from confirmation through delivery in your
              account.
            </span>
          </div>
          <div className="auth-point">
            <span className="auth-point-icon">
              <CheckIcon size={16} />
            </span>
            <span>
              Add a password later if you sign up with Google. You stay in
              control of your login options.
            </span>
          </div>
        </div>
      </div>

      <div className="auth-card">
        <h2>Create your account</h2>
        <p>All fields are required. Use at least 8 characters with a number.</p>

        {error ? (
          <Alert type="error" onDismiss={() => setError("")}>
            {error}
          </Alert>
        ) : null}

        {success ? (
          <>
            <Alert type="success">{success}</Alert>
            <div className="stack-sm">
              <Link href="/login" className="btn btn-primary btn-block">
                Continue to login
              </Link>
              <Link href="/" className="btn btn-secondary btn-block">
                Back to home
              </Link>
            </div>
          </>
        ) : (
          <>
            <form className="form" onSubmit={handleSubmit}>
              <Field label="Full name" htmlFor="register-name">
                <input
                  id="register-name"
                  className="input"
                  autoComplete="name"
                  placeholder="Jane Doe"
                  value={form.name}
                  onChange={update("name")}
                  required
                />
              </Field>

              <Field label="Email address" htmlFor="register-email">
                <input
                  id="register-email"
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
                htmlFor="register-password"
                hint="At least 8 characters, including one letter and one number."
              >
                <input
                  id="register-password"
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={form.password}
                  onChange={update("password")}
                  minLength={8}
                  maxLength={50}
                  required
                />
              </Field>

              <Field label="Confirm password" htmlFor="register-confirm">
                <input
                  id="register-confirm"
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  value={form.confirmPassword}
                  onChange={update("confirmPassword")}
                  minLength={8}
                  maxLength={50}
                  required
                />
              </Field>

              <button
                type="submit"
                className="btn btn-primary btn-block btn-lg"
                disabled={submitting}
              >
                {submitting ? "Creating account…" : "Create account"}
              </button>
            </form>

            <div className="form-divider">or</div>

            <a href="/api/auth/google" className="btn btn-secondary btn-block">
              Sign up with Google
            </a>

            <div className="auth-footer">
              Already have an account? <Link href="/login">Log in</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
