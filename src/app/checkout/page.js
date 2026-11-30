"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useSession } from "@/components/session-provider";
import { ShieldIcon } from "@/components/icons";
import { Alert, Field, PageLoader } from "@/components/ui";
import {
  apiFetch,
  formatCurrency,
  getErrorMessage,
} from "@/lib/client";

const initialAddress = {
  street: "",
  city: "",
  state: "",
  zipCode: "",
  country: "United States",
};

export default function CheckoutPage() {
  const { user, loading } = useSession();
  const [cart, setCart] = useState([]);
  const [total, setTotal] = useState(0);
  const [loadingCart, setLoadingCart] = useState(false);
  const [address, setAddress] = useState(initialAddress);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;

    let active = true;
    setLoadingCart(true);

    apiFetch("/api/products/cart")
      .then((data) => {
        if (!active) return;
        setCart(data?.cart || []);
        setTotal(data?.total || 0);
      })
      .catch((requestError) => {
        if (active && requestError.status !== 401) {
          setError(getErrorMessage(requestError));
        }
      })
      .finally(() => {
        if (active) setLoadingCart(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  function update(field) {
    return (event) => {
      setAddress((current) => ({ ...current, [field]: event.target.value }));
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const data = await apiFetch("/api/payment/create-payment", {
        method: "POST",
        body: {
          items: cart.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
          shippingAddress: address,
          notes: notes || undefined,
        },
      });

      if (!data?.url) {
        throw new Error("Stripe did not return a checkout URL.");
      }

      window.location.assign(data.url);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setSubmitting(false);
    }
  }

  if (loading || loadingCart) {
    return (
      <div className="container">
        <PageLoader label="Preparing secure checkout…" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container centered-page">
        <div className="status-page">
          <div className="status-icon is-warning">
            <ShieldIcon size={28} />
          </div>
          <h1>Sign in to check out</h1>
          <p>Checkout is protected by your verified account.</p>
          <Link href="/login" className="btn btn-primary">
            Log in to continue
          </Link>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="container centered-page">
        <div className="status-page">
          <div className="status-icon is-warning">
            <ShieldIcon size={28} />
          </div>
          <h1>Your cart is empty</h1>
          <p>Add a few products before starting checkout.</p>
          <Link href="/#catalog" className="btn btn-primary">
            Browse products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container checkout-layout">
      <div className="checkout-card">
        <div className="eyebrow">Secure checkout</div>
        <h2>Shipping details</h2>
        <p>
          Stripe handles your payment. We only store the order and shipping
          details needed to fulfill it.
        </p>

        {error ? (
          <Alert type="error" onDismiss={() => setError("")}>
            {error}
          </Alert>
        ) : null}

        <form className="form" onSubmit={handleSubmit}>
          <Field label="Street address" htmlFor="checkout-street">
            <input
              id="checkout-street"
              className="input"
              autoComplete="street-address"
              placeholder="123 Main Street"
              value={address.street}
              onChange={update("street")}
              required
            />
          </Field>

          <div className="form-grid">
            <Field label="City" htmlFor="checkout-city">
              <input
                id="checkout-city"
                className="input"
                autoComplete="address-level2"
                placeholder="New York"
                value={address.city}
                onChange={update("city")}
                required
              />
            </Field>
            <Field label="State / region" htmlFor="checkout-state">
              <input
                id="checkout-state"
                className="input"
                autoComplete="address-level1"
                placeholder="NY"
                value={address.state}
                onChange={update("state")}
              />
            </Field>
            <Field
              label="ZIP / postal code"
              htmlFor="checkout-zip"
              hint="4–10 digits when provided."
            >
              <input
                id="checkout-zip"
                className="input"
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="10001"
                value={address.zipCode}
                onChange={update("zipCode")}
                pattern="[0-9]{4,10}"
              />
            </Field>
            <Field label="Country" htmlFor="checkout-country">
              <input
                id="checkout-country"
                className="input"
                autoComplete="country-name"
                value={address.country}
                onChange={update("country")}
                required
              />
            </Field>
          </div>

          <Field
            label="Order notes"
            htmlFor="checkout-notes"
            hint="Optional. Delivery instructions, gift notes, and similar details."
          >
            <textarea
              id="checkout-notes"
              className="textarea"
              maxLength={500}
              placeholder="Anything we should know about this order?"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </Field>

          <button
            type="submit"
            className="btn btn-primary btn-block btn-lg"
            disabled={submitting}
          >
            {submitting ? "Opening Stripe…" : "Pay securely with Stripe"}
          </button>

          <p className="summary-note">
            You will leave Nexus briefly to complete payment on Stripe. Your
            order is created as pending and confirmed by the webhook.
          </p>
        </form>
      </div>

      <aside className="summary-card">
        <h2>Your order</h2>

        <div className="checkout-summary-items">
          {cart.map((item) => (
            <div className="checkout-summary-item" key={item.id}>
              <img
                src={item.imageUrl || "/images/default-product-image.jpg"}
                alt=""
                onError={(event) => {
                  event.currentTarget.src = "/images/default-product-image.jpg";
                }}
              />
              <div>
                <strong>{item.name}</strong>
                <span>Qty {item.quantity}</span>
              </div>
              <strong>{formatCurrency(item.price * item.quantity)}</strong>
            </div>
          ))}
        </div>

        <div className="summary-row">
          <span>Subtotal</span>
          <strong>{formatCurrency(total)}</strong>
        </div>
        <div className="summary-row">
          <span>Shipping</span>
          <strong>Free</strong>
        </div>
        <div className="summary-row">
          <span>Tax</span>
          <strong>Calculated by the server</strong>
        </div>

        <div className="summary-total">
          <span>Total before tax</span>
          <span>{formatCurrency(total)}</span>
        </div>

        <Link href="/cart" className="btn btn-secondary btn-block">
          Back to cart
        </Link>
      </aside>
    </div>
  );
}
