"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "@/components/session-provider";
import {
  PackageIcon,
  ShieldIcon,
  UserIcon,
} from "@/components/icons";
import {
  Alert,
  Badge,
  EmptyState,
  Field,
  PageLoader,
  StatusBadge,
} from "@/components/ui";
import {
  apiFetch,
  formatCurrency,
  formatDateTime,
  getErrorMessage,
  getProductImage,
} from "@/lib/client";

const TABS = [
  { id: "profile", label: "Profile", icon: UserIcon },
  { id: "security", label: "Security", icon: ShieldIcon },
  { id: "orders", label: "Orders", icon: PackageIcon },
];

export default function AccountPage() {
  const router = useRouter();
  const { user, loading, refresh } = useSession();
  const [tab, setTab] = useState("profile");
  const [settings, setSettings] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState("");
  const [profileForm, setProfileForm] = useState({ name: "", avatar: "" });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [addPasswordForm, setAddPasswordForm] = useState({
    password: "",
    confirmPassword: "",
  });
  const [deletePassword, setDeletePassword] = useState("");

  useEffect(() => {
    if (!user) return;

    setProfileForm({
      name: user.name || "",
      avatar: user.avatar || "",
    });
  }, [user]);

  useEffect(() => {
    if (!user) return;

    apiFetch("/api/account/settings")
      .then((data) => setSettings(data?.data?.settings || null))
      .catch((error) => {
        if (error.status !== 401) {
          setNotice({ type: "error", message: getErrorMessage(error) });
        }
      });
  }, [user]);

  useEffect(() => {
    if (!user) return;

    let active = true;
    setOrdersLoading(true);

    apiFetch("/api/products/order-history")
      .then((data) => {
        if (active) setOrders(data?.orders || []);
      })
      .catch((error) => {
        if (active && error.status !== 401) {
          setNotice({ type: "error", message: getErrorMessage(error) });
        }
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (loading) {
    return (
      <div className="container">
        <PageLoader label="Loading your account…" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container centered-page">
        <div className="status-page">
          <div className="status-icon is-warning">
            <UserIcon size={28} />
          </div>
          <h1>Sign in to view your account</h1>
          <p>
            Your profile, security settings, and order history are available
            after you log in.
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

  async function updateProfile(event) {
    event.preventDefault();
    setBusy("profile");
    setNotice(null);

    try {
      await apiFetch("/api/account/profile", {
        method: "PATCH",
        body: profileForm,
      });
      await refresh();
      setNotice({ type: "success", message: "Profile updated successfully." });
    } catch (error) {
      setNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusy("");
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setBusy("password");
    setNotice(null);

    try {
      const data = await apiFetch("/api/account/change-password", {
        method: "PATCH",
        body: passwordForm,
      });
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
      setNotice({
        type: "success",
        message: data?.message || "Password changed successfully.",
      });
    } catch (error) {
      setNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusy("");
    }
  }

  async function addPassword(event) {
    event.preventDefault();
    setBusy("add-password");
    setNotice(null);

    try {
      const data = await apiFetch("/api/account/add-password", {
        method: "POST",
        body: addPasswordForm,
      });
      setAddPasswordForm({ password: "", confirmPassword: "" });
      setSettings((current) => ({ ...current, hasPassword: true }));
      await refresh();
      setNotice({
        type: "success",
        message: data?.message || "Password added successfully.",
      });
    } catch (error) {
      setNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusy("");
    }
  }

  async function unsubscribe() {
    setBusy("unsubscribe");
    setNotice(null);

    try {
      const data = await apiFetch("/api/account/unsubscribe");
      setNotice({
        type: "success",
        message: data?.message || "Unsubscribed from marketing email.",
      });
    } catch (error) {
      setNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusy("");
    }
  }

  async function deleteAccount(event) {
    event.preventDefault();

    if (
      !window.confirm(
        "This permanently deletes your account and cannot be undone. Continue?",
      )
    ) {
      return;
    }

    setBusy("delete");
    setNotice(null);

    try {
      await apiFetch("/api/account/delete", {
        method: "DELETE",
        body: { password: deletePassword || undefined },
      });
      await refresh();
      router.push("/");
      router.refresh();
    } catch (error) {
      setNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusy("");
    }
  }

  const hasPassword = settings?.hasPassword ?? user.authProvider?.includes("local");
  const initial = user.name?.trim()?.charAt(0)?.toUpperCase() || "?";

  return (
    <div className="container account-layout">
      <aside className="account-sidebar">
        <div className="account-profile">
          {user.avatar ? (
            <img src={user.avatar} alt="" className="avatar avatar-lg" />
          ) : (
            <span className="avatar avatar-lg avatar-fallback">{initial}</span>
          )}
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <Badge tone={user.isVerified ? "success" : "warning"}>
              {user.isVerified ? "Verified" : "Unverified"}
            </Badge>
            <Badge tone={user.userRole === "admin" ? "brand" : "neutral"}>
              {user.userRole}
            </Badge>
          </div>
        </div>

        <nav className="account-nav" aria-label="Account sections">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={tab === id ? "is-active" : ""}
              onClick={() => setTab(id)}
            >
              <Icon size={17} />
              {label}
              {id === "orders" && orders.length ? (
                <Badge tone="brand">{orders.length}</Badge>
              ) : null}
            </button>
          ))}
          <Link href="/cart" className="nav-link" style={{ marginTop: 6 }}>
            View cart
          </Link>
        </nav>
      </aside>

      <div className="account-main">
        {notice ? (
          <Alert type={notice.type} onDismiss={() => setNotice(null)}>
            {notice.message}
          </Alert>
        ) : null}

        {tab === "profile" ? (
          <>
            <div className="account-panel">
              <h2>Profile details</h2>
              <p>Update how your name and avatar appear across the store.</p>

              <form className="form" onSubmit={updateProfile}>
                <div className="form-grid">
                  <Field label="Full name" htmlFor="profile-name">
                    <input
                      id="profile-name"
                      className="input"
                      value={profileForm.name}
                      onChange={(event) =>
                        setProfileForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      required
                    />
                  </Field>
                  <Field
                    label="Avatar URL"
                    htmlFor="profile-avatar"
                    hint="Optional. Use a public image URL."
                  >
                    <input
                      id="profile-avatar"
                      className="input"
                      type="url"
                      placeholder="https://…"
                      value={profileForm.avatar}
                      onChange={(event) =>
                        setProfileForm((current) => ({
                          ...current,
                          avatar: event.target.value,
                        }))
                      }
                    />
                  </Field>
                </div>

                <div className="form-actions">
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={busy === "profile"}
                  >
                    {busy === "profile" ? "Saving…" : "Save profile"}
                  </button>
                </div>
              </form>
            </div>

            <div className="account-panel">
              <h2>Account overview</h2>
              <p>Read-only details about your account and verification status.</p>

              <div className="detail-list">
                <div className="detail-row">
                  <span>Email</span>
                  <strong>{user.email}</strong>
                </div>
                <div className="detail-row">
                  <span>Role</span>
                  <strong style={{ textTransform: "capitalize" }}>{user.userRole}</strong>
                </div>
                <div className="detail-row">
                  <span>Login methods</span>
                  <strong>{user.authProvider?.join(", ") || "local"}</strong>
                </div>
                <div className="detail-row">
                  <span>Verified at</span>
                  <strong>{formatDateTime(user.verifiedAt)}</strong>
                </div>
                <div className="detail-row">
                  <span>Member since</span>
                  <strong>{formatDateTime(user.createdAt)}</strong>
                </div>
              </div>
            </div>
          </>
        ) : null}

        {tab === "security" ? (
          <>
            <div className="account-panel">
              <h2>{hasPassword ? "Change password" : "Add a password"}</h2>
              <p>
                {hasPassword
                  ? "Use a strong password that you do not use anywhere else."
                  : "This account currently uses social login. Add a password to sign in with email as well."}
              </p>

              {hasPassword ? (
                <form className="form" onSubmit={changePassword}>
                  <Field label="Current password" htmlFor="current-password">
                    <input
                      id="current-password"
                      className="input"
                      type="password"
                      autoComplete="current-password"
                      value={passwordForm.currentPassword}
                      onChange={(event) =>
                        setPasswordForm((current) => ({
                          ...current,
                          currentPassword: event.target.value,
                        }))
                      }
                      required
                    />
                  </Field>
                  <div className="form-grid">
                    <Field label="New password" htmlFor="new-password">
                      <input
                        id="new-password"
                        className="input"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={50}
                        value={passwordForm.newPassword}
                        onChange={(event) =>
                          setPasswordForm((current) => ({
                            ...current,
                            newPassword: event.target.value,
                          }))
                        }
                        required
                      />
                    </Field>
                    <Field label="Confirm new password" htmlFor="confirm-password">
                      <input
                        id="confirm-password"
                        className="input"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={50}
                        value={passwordForm.confirmNewPassword}
                        onChange={(event) =>
                          setPasswordForm((current) => ({
                            ...current,
                            confirmNewPassword: event.target.value,
                          }))
                        }
                        required
                      />
                    </Field>
                  </div>
                  <div className="form-actions">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={busy === "password"}
                    >
                      {busy === "password" ? "Updating…" : "Update password"}
                    </button>
                  </div>
                </form>
              ) : (
                <form className="form" onSubmit={addPassword}>
                  <div className="form-grid">
                    <Field label="New password" htmlFor="add-password">
                      <input
                        id="add-password"
                        className="input"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={50}
                        value={addPasswordForm.password}
                        onChange={(event) =>
                          setAddPasswordForm((current) => ({
                            ...current,
                            password: event.target.value,
                          }))
                        }
                        required
                      />
                    </Field>
                    <Field
                      label="Confirm password"
                      htmlFor="add-password-confirm"
                    >
                      <input
                        id="add-password-confirm"
                        className="input"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={50}
                        value={addPasswordForm.confirmPassword}
                        onChange={(event) =>
                          setAddPasswordForm((current) => ({
                            ...current,
                            confirmPassword: event.target.value,
                          }))
                        }
                        required
                      />
                    </Field>
                  </div>
                  <div className="form-actions">
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={busy === "add-password"}
                    >
                      {busy === "add-password" ? "Adding…" : "Add password"}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="account-panel">
              <h2>Marketing email</h2>
              <p>
                Transactional emails such as order receipts are always sent.
                Marketing messages are optional.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={unsubscribe}
                disabled={busy === "unsubscribe"}
              >
                {busy === "unsubscribe" ? "Updating…" : "Unsubscribe from marketing"}
              </button>
            </div>

            <div className="account-panel">
              <h2>Danger zone</h2>
              <p>
                Permanently delete your account, order history, and saved
                preferences. This cannot be undone.
              </p>
              <form className="form" onSubmit={deleteAccount}>
                {hasPassword ? (
                  <Field
                    label="Confirm with your password"
                    htmlFor="delete-password"
                    hint="Required because this account has a password."
                  >
                    <input
                      id="delete-password"
                      className="input"
                      type="password"
                      autoComplete="current-password"
                      value={deletePassword}
                      onChange={(event) => setDeletePassword(event.target.value)}
                      required
                    />
                  </Field>
                ) : null}
                <div className="form-actions">
                  <button
                    type="submit"
                    className="btn btn-danger"
                    disabled={busy === "delete"}
                  >
                    {busy === "delete" ? "Deleting…" : "Delete my account"}
                  </button>
                </div>
              </form>
            </div>
          </>
        ) : null}

        {tab === "orders" ? (
          <div className="account-panel">
            <h2>Order history</h2>
            <p>Every order placed with this account, newest first.</p>

            {ordersLoading ? (
              <PageLoader label="Loading orders…" />
            ) : orders.length === 0 ? (
              <EmptyState
                icon={<PackageIcon size={24} />}
                title="No orders yet"
                description="Once you complete checkout, your orders will appear here."
                action={
                  <Link href="/#catalog" className="btn btn-primary">
                    Start shopping
                  </Link>
                }
              />
            ) : (
              <div className="order-list">
                {orders.map((order) => (
                  <article className="order-card" key={order._id}>
                    <div className="order-head">
                      <div>
                        <div className="order-id">#{String(order._id).slice(-10)}</div>
                        <div className="order-meta">
                          <span>{formatDateTime(order.createdAt)}</span>
                          <span>·</span>
                          <span>{order.items?.length || 0} items</span>
                        </div>
                      </div>
                      <div className="row">
                        <StatusBadge status={order.orderStatus} />
                        <StatusBadge status={order.paymentStatus} />
                      </div>
                    </div>

                    <div className="order-items">
                      {(order.items || []).map((item, index) => {
                        const product = item.product;
                        const image =
                          item.image ||
                          (product && getProductImage(product)) ||
                          "/images/default-product-image.jpg";
                        const name = item.name || product?.name || "Product";

                        return (
                          <div className="order-item" key={`${order._id}-${index}`}>
                            <img
                              src={image}
                              alt=""
                              onError={(event) => {
                                event.currentTarget.src =
                                  "/images/default-product-image.jpg";
                              }}
                            />
                            <div className="order-item-info">
                              <strong>{name}</strong>
                              <span>Quantity {item.quantity}</span>
                            </div>
                            <div className="order-item-price">
                              {formatCurrency(item.price * item.quantity)}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="order-foot">
                      <span>
                        Subtotal <strong>{formatCurrency(order.subtotal)}</strong>
                      </span>
                      <span>
                        Tax <strong>{formatCurrency(order.tax)}</strong>
                      </span>
                      <span>
                        Total <strong>{formatCurrency(order.total)}</strong>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
