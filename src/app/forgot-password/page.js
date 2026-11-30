"use client";

import Link from "next/link";
import { useState } from "react";

import { ShieldIcon, SparkIcon } from "@/components/icons";
import { Alert, Field } from "@/components/ui";
import { apiFetch, getErrorMessage } from "@/lib/client";

const initialForm = {
  email: "",
  newPassword: "",
  confirmNewPassword: "",
};

export default function ForgotPasswordPage() {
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
      const data = await apiFetch("/api/password/forgot-password", {
        method: "POST",
        body: form,
      });
      setSuccess(
        data?.message ||
          "Reset approval link sent. Check your email to approve the change.",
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
          <SparkIcon size={14} /> Account recovery
        </div>
        <h1>Reset your password without losing your account.</h1>
        <p>
          Choose a new password below. For your protection, we email an approval
          link that must be opened before the new password becomes active.
        </p>

        <div className="auth-points">
          <div className="auth-point">
            <span className="auth-point-icon">
              <ShieldIcon size={16} />
            </span>
            <span>
              The reset link expires automatically and can only be used once.
            </span>
          </div>
          <div className="auth-point">
            <span className="auth-point-icon">
              <ShieldIcon size={16} />
            </span>
            <span>
              The approval email includes device and location details so you can
              spot unexpected requests.
            </span>
          </div>
        </div>
      </div>

      <div className="auth-card">
        <h2>Request a password reset</h2>
        <p>Enter your account email and the password you want to use.</p>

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
                Back to login
              </Link>
              <Link href="/" className="btn btn-secondary btn-block">
                Return home
              </Link>
            </div>
          </>
        ) : (
          <form className="form" onSubmit={handleSubmit}>
            <Field label="Email address" htmlFor="reset-email">
              <input
                id="reset-email"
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
              label="New password"
              htmlFor="reset-password"
              hint="At least 8 characters, including one letter and one number."
            >
              <input
                id="reset-password"
                className="input"
                type="password"
                autoComplete="new-password"
                placeholder="New password"
                value={form.newPassword}
                onChange={update("newPassword")}
                minLength={8}
                maxLength={50}
                required
              />
            </Field>

            <Field label="Confirm new password" htmlFor="reset-confirm">
              <input
                id="reset-confirm"
                className="input"
                type="password"
                autoComplete="new-password"
                placeholder="Repeat the new password"
                value={form.confirmNewPassword}
                onChange={update("confirmNewPassword")}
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
              {submitting ? "Sending approval link…" : "Send approval link"}
            </button>
          </form>
        )}

        <div className="auth-footer">
          Remembered it? <Link href="/login">Back to login</Link>
        </div>
      </div>
    </div>
  );
}
