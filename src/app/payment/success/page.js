"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { CheckIcon } from "@/components/icons";

export default function PaymentSuccessPage() {
  const [orderId, setOrderId] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setOrderId(params.get("orderId") || "");
  }, []);

  return (
    <div className="container centered-page">
      <div className="status-page">
        <div className="status-icon">
          <CheckIcon size={30} />
        </div>
        <h1>Payment received</h1>
        <p>
          Thank you for your order. Stripe has completed the payment, and your
          order is being confirmed by our webhook. You can follow its progress
          from your account.
        </p>

        {orderId ? <div className="mono">Order {orderId}</div> : null}

        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/account" className="btn btn-primary">
            View my orders
          </Link>
          <Link href="/#catalog" className="btn btn-secondary">
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
