"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { CloseIcon } from "@/components/icons";

export default function PaymentCancelPage() {
  const [orderId, setOrderId] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setOrderId(params.get("orderId") || "");
  }, []);

  return (
    <div className="container centered-page">
      <div className="status-page">
        <div className="status-icon is-warning">
          <CloseIcon size={28} />
        </div>
        <h1>Checkout cancelled</h1>
        <p>
          No payment was taken. Your cart is still saved, so you can review it
          and try again whenever you are ready.
        </p>

        {orderId ? <div className="mono">Order {orderId}</div> : null}

        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/cart" className="btn btn-primary">
            Return to cart
          </Link>
          <Link href="/#catalog" className="btn btn-secondary">
            Keep shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
