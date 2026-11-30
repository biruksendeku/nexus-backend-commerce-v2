"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { CheckIcon, CloseIcon } from "@/components/icons";
import { PageLoader } from "@/components/ui";
import { apiFetch, getErrorMessage } from "@/lib/client";

export default function PasswordResetPage() {
  const params = useParams();
  const token = Array.isArray(params?.token) ? params.token[0] : params?.token;
  const started = useRef(false);
  const [state, setState] = useState({
    status: "loading",
    message: "Approving your password reset…",
  });

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!token) {
      setState({
        status: "error",
        message: "This reset link is missing a token.",
      });
      return;
    }

    apiFetch(`/api/password/reset/${encodeURIComponent(token)}`)
      .then((data) => {
        setState({
          status: "success",
          message:
            data?.message ||
            "Password updated successfully. You can now log in with your new password.",
        });
      })
      .catch((error) => {
        setState({
          status: "error",
          message: getErrorMessage(error),
        });
      });
  }, [token]);

  if (state.status === "loading") {
    return (
      <div className="container centered-page">
        <PageLoader label={state.message} />
      </div>
    );
  }

  const isSuccess = state.status === "success";

  return (
    <div className="container centered-page">
      <div className="status-page">
        <div className={`status-icon ${isSuccess ? "" : "is-danger"}`}>
          {isSuccess ? <CheckIcon size={28} /> : <CloseIcon size={28} />}
        </div>
        <h1>{isSuccess ? "Password updated" : "Reset link unavailable"}</h1>
        <p>{state.message}</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/login" className="btn btn-primary">
            Go to login
          </Link>
          <Link href="/forgot-password" className="btn btn-secondary">
            Request another link
          </Link>
        </div>
      </div>
    </div>
  );
}
