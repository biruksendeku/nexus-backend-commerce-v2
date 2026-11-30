"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useSession } from "@/components/session-provider";
import {
  CartIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons";
import {
  Alert,
  EmptyState,
  PageLoader,
} from "@/components/ui";
import {
  apiFetch,
  formatCurrency,
  getCartCount,
  getErrorMessage,
} from "@/lib/client";

export default function CartPage() {
  const { user, loading, refreshCart } = useSession();
  const [cart, setCart] = useState([]);
  const [total, setTotal] = useState(0);
  const [loadingCart, setLoadingCart] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState(null);

  async function loadCart() {
    setLoadingCart(true);

    try {
      const data = await apiFetch("/api/products/cart");
      setCart(data?.cart || []);
      setTotal(data?.total || 0);
    } catch (error) {
      if (error.status !== 401 && error.status !== 403) {
        setNotice({ type: "error", message: getErrorMessage(error) });
      }
    } finally {
      setLoadingCart(false);
    }
  }

  useEffect(() => {
    if (user) loadCart();
  }, [user]);

  async function updateQuantity(item, quantity) {
    setBusyId(item.id);
    setNotice(null);

    try {
      await apiFetch(`/api/products/update-cart/${item.id}`, {
        method: "PATCH",
        body: { quantity },
      });
      await loadCart();
      await refreshCart();
    } catch (error) {
      setNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusyId("");
    }
  }

  async function removeItem(item) {
    setBusyId(item.id);
    setNotice(null);

    try {
      await apiFetch(`/api/products/remove-from-cart/${item.id}`, {
        method: "POST",
      });
      await loadCart();
      await refreshCart();
      setNotice({
        type: "success",
        message: `${item.name} was removed from your cart.`,
      });
    } catch (error) {
      setNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusyId("");
    }
  }

  if (loading) {
    return (
      <div className="container">
        <PageLoader label="Loading your cart…" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container centered-page">
        <div className="status-page">
          <div className="status-icon is-warning">
            <CartIcon size={28} />
          </div>
          <h1>Sign in to view your cart</h1>
          <p>
            Your cart is saved with your verified account so it is ready when
            you return.
          </p>
          <div className="row" style={{ justifyContent: "center" }}>
            <Link href="/login" className="btn btn-primary">
              Log in
            </Link>
            <Link href="/register" className="btn btn-secondary">
              Create account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const itemCount = getCartCount(cart);

  return (
    <div className="container cart-layout">
      <div>
        <div className="spread" style={{ marginBottom: 20 }}>
          <div>
            <div className="eyebrow">Your bag</div>
            <h1 style={{ margin: "5px 0 0", fontSize: 34 }}>Shopping cart</h1>
          </div>
          <Link href="/#catalog" className="btn btn-secondary btn-sm">
            Continue shopping
          </Link>
        </div>

        {notice ? (
          <Alert type={notice.type} onDismiss={() => setNotice(null)}>
            {notice.message}
          </Alert>
        ) : null}

        {loadingCart ? (
          <PageLoader label="Loading cart items…" />
        ) : cart.length === 0 ? (
          <EmptyState
            icon={<CartIcon size={25} />}
            title="Your cart is empty"
            description="Browse the catalog and add something you love. Items stay in your cart across devices."
            action={
              <Link href="/#catalog" className="btn btn-primary">
                Browse products
              </Link>
            }
          />
        ) : (
          <div className="cart-items">
            {cart.map((item) => (
              <article className="cart-item" key={item.id}>
                <img
                  src={item.imageUrl || "/images/default-product-image.jpg"}
                  alt={item.name}
                  onError={(event) => {
                    event.currentTarget.src = "/images/default-product-image.jpg";
                  }}
                />

                <div className="cart-item-info">
                  <h3>{item.name}</h3>
                  <p>{formatCurrency(item.price)} each</p>

                  <div className="cart-item-actions">
                    <div className="quantity-control">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item, item.quantity - 1)}
                        disabled={busyId === item.id}
                        aria-label="Decrease quantity"
                      >
                        <MinusIcon />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item, item.quantity + 1)}
                        disabled={busyId === item.id}
                        aria-label="Increase quantity"
                      >
                        <PlusIcon />
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeItem(item)}
                      disabled={busyId === item.id}
                    >
                      <TrashIcon size={15} />
                      Remove
                    </button>
                  </div>
                </div>

                <div className="cart-item-total">
                  <strong>{formatCurrency(item.price * item.quantity)}</strong>
                  <span>{item.quantity} × {formatCurrency(item.price)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <aside className="summary-card">
        <h2>Order summary</h2>

        <div className="summary-row">
          <span>Items</span>
          <strong>{itemCount}</strong>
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
          <strong>Calculated at checkout</strong>
        </div>

        <div className="summary-total">
          <span>Estimated total</span>
          <span>{formatCurrency(total)}</span>
        </div>

        <Link
          href="/checkout"
          className={`btn btn-primary btn-block btn-lg ${
            cart.length === 0 ? "is-disabled" : ""
          }`}
          aria-disabled={cart.length === 0}
          onClick={(event) => {
            if (cart.length === 0) event.preventDefault();
          }}
        >
          Proceed to checkout
        </Link>

        <p className="summary-note">
          You will be redirected to Stripe to complete payment securely. Your
          order is confirmed after the payment webhook is received.
        </p>
      </aside>
    </div>
  );
}
