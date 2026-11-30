"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useSession } from "@/components/session-provider";
import {
  ChartIcon,
  CheckIcon,
  PackageIcon,
  SearchIcon,
  ShieldIcon,
  TrashIcon,
  UserIcon,
  UsersIcon,
} from "@/components/icons";
import {
  Alert,
  Badge,
  EmptyState,
  Field,
  PageLoader,
  StatCard,
  StatusBadge,
  TableShell,
} from "@/components/ui";
import {
  apiFetch,
  formatCurrency,
  formatDateTime,
  getErrorMessage,
  getProductImage,
} from "@/lib/client";

const TABS = [
  { id: "overview", label: "Overview", icon: ChartIcon },
  { id: "products", label: "Products", icon: PackageIcon },
  { id: "orders", label: "Orders", icon: CheckIcon },
  { id: "users", label: "Customers", icon: UsersIcon },
  { id: "errors", label: "Error logs", icon: ShieldIcon },
];

const PRODUCT_CATEGORIES = [
  "clothing",
  "electronics",
  "books",
  "home",
  "sports",
  "beauty",
  "toys",
  "other",
];

const PRODUCT_STATUSES = ["in stock", "out of stock", "pre-order"];
const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];
const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];

function changeLabel(change) {
  const value = Number(change || 0);
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export default function AdminPage() {
  const { user, loading } = useSession();
  const [tab, setTab] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [notice, setNotice] = useState(null);
  const [dashboardVersion, setDashboardVersion] = useState(0);

  const isAdmin = user?.userRole === "admin";

  useEffect(() => {
    if (!isAdmin) return;

    let active = true;
    setDashboardLoading(true);

    apiFetch("/api/admin/dashboard")
      .then((data) => {
        if (active) setDashboard(data?.data || null);
      })
      .catch((error) => {
        if (active) {
          setNotice({ type: "error", message: getErrorMessage(error) });
        }
      })
      .finally(() => {
        if (active) setDashboardLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin, dashboardVersion]);

  function refreshDashboard() {
    setDashboardVersion((value) => value + 1);
  }

  if (loading) {
    return (
      <div className="container">
        <PageLoader label="Checking admin access…" />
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
          <h1>Admin access required</h1>
          <p>Sign in with an administrator account to open the dashboard.</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <Link href="/login" className="btn btn-primary">
              Log in
            </Link>
            <Link href="/" className="btn btn-secondary">
              Back to store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container centered-page">
        <div className="status-page">
          <div className="status-icon is-danger">
            <ShieldIcon size={28} />
          </div>
          <h1>You do not have admin access</h1>
          <p>
            This area is limited to administrator accounts. Return to the store
            or open your own account.
          </p>
          <div className="row" style={{ justifyContent: "center" }}>
            <Link href="/account" className="btn btn-primary">
              My account
            </Link>
            <Link href="/" className="btn btn-secondary">
              Back to store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="container">
        <div className="admin-header">
          <div>
            <div className="eyebrow">Admin workspace</div>
            <h1>Store operations</h1>
            <p>
              Signed in as {user.name} · {user.email}
            </p>
          </div>
          <div className="row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={refreshDashboard}
              disabled={dashboardLoading}
            >
              {dashboardLoading ? "Refreshing…" : "Refresh data"}
            </button>
            <Link href="/" className="btn btn-primary btn-sm">
              View storefront
            </Link>
          </div>
        </div>

        <div className="admin-tabs" role="tablist" aria-label="Admin sections">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`admin-tab ${tab === id ? "is-active" : ""}`}
              onClick={() => setTab(id)}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        {notice ? (
          <Alert type={notice.type} onDismiss={() => setNotice(null)}>
            {notice.message}
          </Alert>
        ) : null}

        {tab === "overview" ? (
          <OverviewPanel
            dashboard={dashboard}
            loading={dashboardLoading}
            onRefresh={refreshDashboard}
            onNavigate={setTab}
          />
        ) : null}

        {tab === "products" ? (
          <ProductsPanel
            onNotice={setNotice}
            onChanged={refreshDashboard}
          />
        ) : null}

        {tab === "orders" ? (
          <OrdersPanel onNotice={setNotice} onChanged={refreshDashboard} />
        ) : null}

        {tab === "users" ? (
          <UsersPanel
            currentUser={user}
            onNotice={setNotice}
            onChanged={refreshDashboard}
          />
        ) : null}

        {tab === "errors" ? <ErrorsPanel onNotice={setNotice} /> : null}
      </div>
    </div>
  );
}

function OverviewPanel({ dashboard, loading, onRefresh, onNavigate }) {
  if (loading && !dashboard) {
    return <PageLoader label="Loading dashboard metrics…" />;
  }

  if (!dashboard) {
    return (
      <EmptyState
        icon={<ChartIcon size={24} />}
        title="Dashboard data unavailable"
        description="Refresh to try loading the latest store metrics."
        action={
          <button type="button" className="btn btn-secondary" onClick={onRefresh}>
            Try again
          </button>
        }
      />
    );
  }

  const { revenue, orders, products, users } = dashboard;
  const topSelling = orders?.topSelling || [];
  const recentOrders = orders?.recent || [];
  const recentUsers = users?.recent || [];

  return (
    <div className="admin-grid">
      <div className="stat-grid">
        <StatCard
          label="Revenue today"
          value={formatCurrency(revenue?.today)}
          hint={`${changeLabel(revenue?.dailyChange?.change)} vs yesterday`}
          tone="success"
          icon={<ChartIcon size={17} />}
        />
        <StatCard
          label="All-time revenue"
          value={formatCurrency(revenue?.allTime)}
          hint="Paid orders only"
          icon={<CheckIcon size={17} />}
        />
        <StatCard
          label="Customers"
          value={users?.total ?? 0}
          hint={`${recentUsers.length} joined recently`}
          icon={<UsersIcon size={17} />}
        />
        <StatCard
          label="Products"
          value={products?.total ?? 0}
          hint={`${products?.inStock ?? 0} in stock · ${products?.outOfStock ?? 0} out`}
          tone="warning"
          icon={<PackageIcon size={17} />}
        />
      </div>

      <div className="admin-two-col">
        <section className="admin-section">
          <div className="admin-section-head">
            <div>
              <h2>Top selling products</h2>
              <p>By quantity sold across fulfilled orders.</p>
            </div>
            <Badge tone="brand">{topSelling.length}</Badge>
          </div>

          <TableShell
            empty={
              <div className="table-empty">No sales data yet.</div>
            }
          >
            <thead>
              <tr>
                <th>Product</th>
                <th>Sold</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topSelling.map((item) => (
                <tr key={String(item._id)}>
                  <td>
                    <div className="row" style={{ flexWrap: "nowrap" }}>
                      <img
                        className="table-thumb"
                        src={item.image || "/images/default-product-image.jpg"}
                        alt=""
                        onError={(event) => {
                          event.currentTarget.src =
                            "/images/default-product-image.jpg";
                        }}
                      />
                      <span className="cell-strong">
                        {item.name || item.productDetails?.name || "Product"}
                      </span>
                    </div>
                  </td>
                  <td>{item.count}</td>
                  <td>{formatCurrency(item.totalRevenue)}</td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </section>

        <section className="admin-section">
          <div className="admin-section-head">
            <div>
              <h2>Order health</h2>
              <p>Current fulfillment snapshot.</p>
            </div>
          </div>

          <div className="detail-list">
            <div className="detail-row">
              <span>Pending orders</span>
              <strong>{orders?.pending?.length ?? 0}</strong>
            </div>
            <div className="detail-row">
              <span>Cancelled orders</span>
              <strong>{orders?.cancelled?.length ?? 0}</strong>
            </div>
            <div className="detail-row">
              <span>Orders today</span>
              <strong>{orders?.today?.length ?? 0}</strong>
            </div>
            <div className="detail-row">
              <span>Orders yesterday</span>
              <strong>{orders?.yesterday?.length ?? 0}</strong>
            </div>
            <div className="detail-row">
              <span>Daily order change</span>
              <strong>{changeLabel(orders?.dailyChange?.change)}</strong>
            </div>
            <div className="detail-row">
              <span>Out of stock</span>
              <strong>{products?.outOfStock ?? 0}</strong>
            </div>
          </div>
        </section>
      </div>

      <div className="admin-two-col">
        <section className="admin-section">
          <div className="admin-section-head">
            <div>
              <h2>Recent orders</h2>
              <p>Latest orders across all customers.</p>
            </div>
            <button
              type="button"
              className="text-link"
              onClick={() => onNavigate("orders")}
            >
              Manage
            </button>
          </div>

          <TableShell
            empty={<div className="table-empty">No recent orders.</div>}
          >
            <thead>
              <tr>
                <th>Order</th>
                <th>Total</th>
                <th>Status</th>
                <th>Placed</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.slice(0, 6).map((order) => (
                <tr key={order._id}>
                  <td className="cell-strong mono">
                    #{String(order._id).slice(-8)}
                  </td>
                  <td>{formatCurrency(order.total)}</td>
                  <td>
                    <StatusBadge status={order.orderStatus} />
                  </td>
                  <td className="cell-muted">{formatDateTime(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </section>

        <section className="admin-section">
          <div className="admin-section-head">
            <div>
              <h2>Recent customers</h2>
              <p>Newest accounts created.</p>
            </div>
          </div>

          <TableShell
            empty={<div className="table-empty">No recent customers.</div>}
          >
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {recentUsers.slice(0, 6).map((customer) => (
                <tr key={customer._id}>
                  <td className="cell-strong">{customer.name}</td>
                  <td className="cell-muted">{customer.email}</td>
                  <td className="cell-muted">{formatDateTime(customer.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </section>
      </div>
    </div>
  );
}

function ProductsPanel({ onNotice, onChanged }) {
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState(null);
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);

    const query = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (submittedSearch) query.set("search", submittedSearch);

    apiFetch(`/api/admin/products?${query.toString()}`)
      .then((data) => {
        if (!active) return;
        setProducts(data?.data || []);
        setStats(data?.stats || null);
        setPagination(data?.pagination || null);
      })
      .catch((error) => {
        if (active) onNotice({ type: "error", message: getErrorMessage(error) });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, submittedSearch, version, onNotice]);

  function reload() {
    setVersion((value) => value + 1);
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }

    setDeletingId(product._id);

    try {
      await apiFetch(`/api/admin/products/${product._id}`, {
        method: "DELETE",
      });
      onNotice({ type: "success", message: "Product deleted." });
      reload();
      onChanged();
    } catch (error) {
      onNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div className="admin-grid">
      <div className="stat-grid">
        <StatCard label="Total products" value={stats?.total ?? 0} />
        <StatCard label="In stock" value={stats?.inStock ?? 0} tone="success" />
        <StatCard
          label="Out of stock"
          value={stats?.outOfStock ?? 0}
          tone="danger"
        />
        <StatCard label="Popular" value={stats?.popular ?? 0} tone="warning" />
      </div>

      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <h2>Product catalog</h2>
            <p>Create, edit, and remove products from the store.</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setEditing("new")}
          >
            Add product
          </button>
        </div>

        {editing ? (
          <div className="panel" style={{ marginBottom: 18 }}>
            <div className="spread" style={{ marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0 }}>
                  {editing === "new" ? "New product" : `Edit ${editing.name}`}
                </h3>
                <p className="muted small" style={{ margin: "3px 0 0" }}>
                  Images are uploaded to Cloudinary. Max 5 images.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
            </div>

            <ProductForm
              key={editing === "new" ? "new" : editing._id}
              product={editing === "new" ? null : editing}
              onNotice={onNotice}
              onCancel={() => setEditing(null)}
              onSaved={() => {
                setEditing(null);
                reload();
                onChanged();
              }}
            />
          </div>
        ) : null}

        <form
          className="admin-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setSubmittedSearch(search.trim());
          }}
        >
          <div className="search-box">
            <SearchIcon size={17} />
            <input
              className="input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products…"
            />
          </div>
          <button type="submit" className="btn btn-secondary btn-sm">
            Search
          </button>
          {submittedSearch ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setSearch("");
                setSubmittedSearch("");
                setPage(1);
              }}
            >
              Clear
            </button>
          ) : null}
        </form>

        {loading ? (
          <PageLoader label="Loading products…" />
        ) : (
          <TableShell
            empty={
              <EmptyState
                icon={<PackageIcon size={24} />}
                title="No products yet"
                description="Add your first product to start selling."
                action={
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setEditing("new")}
                  >
                    Add product
                  </button>
                }
              />
            }
          >
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id}>
                  <td>
                    <div className="row" style={{ flexWrap: "nowrap" }}>
                      <img
                        className="table-thumb"
                        src={getProductImage(product)}
                        alt=""
                        onError={(event) => {
                          event.currentTarget.src =
                            "/images/default-product-image.jpg";
                        }}
                      />
                      <span className="cell-strong">{product.name}</span>
                    </div>
                  </td>
                  <td className="cell-muted">{product.category}</td>
                  <td>{formatCurrency(product.price)}</td>
                  <td>{product.quantity}</td>
                  <td>
                    <StatusBadge status={product.status} />
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setEditing(product)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => deleteProduct(product)}
                        disabled={deletingId === product._id}
                        aria-label={`Delete ${product.name}`}
                      >
                        <TrashIcon size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}

        {pagination && pagination.totalPages > 1 ? (
          <div className="pagination">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={!pagination.hasPrevPage}
            >
              Previous
            </button>
            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                setPage((value) => Math.min(pagination.totalPages, value + 1))
              }
              disabled={!pagination.hasNextPage}
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function ProductForm({ product, onNotice, onCancel, onSaved }) {
  const [form, setForm] = useState({
    name: product?.name || "",
    price: product?.price ?? "",
    quantity: product?.quantity ?? "",
    category: product?.category || "clothing",
    deliveryTime: product?.deliveryTime || "3-5 days",
    productInfo: product?.productInfo || "",
    status: product?.status || "in stock",
  });
  const [files, setFiles] = useState([]);
  const [deleteImages, setDeleteImages] = useState([]);
  const [saving, setSaving] = useState(false);

  function update(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
    };
  }

  function toggleDelete(publicId) {
    setDeleteImages((current) =>
      current.includes(publicId)
        ? current.filter((id) => id !== publicId)
        : [...current, publicId],
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);

    try {
      const data = new FormData();

      for (const [key, value] of Object.entries(form)) {
        data.append(key, value);
      }

      files.forEach((file) => data.append("images", file));
      deleteImages.forEach((publicId) =>
        data.append("deleteImages[]", publicId),
      );

      await apiFetch(
        product ? `/api/admin/products/${product._id}` : "/api/admin/create",
        {
          method: product ? "PATCH" : "POST",
          body: data,
        },
      );

      onNotice({
        type: "success",
        message: product ? "Product updated." : "Product created.",
      });
      onSaved();
    } catch (error) {
      onNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form admin-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <Field label="Product name" htmlFor="admin-product-name">
          <input
            id="admin-product-name"
            className="input"
            value={form.name}
            onChange={update("name")}
            required
          />
        </Field>
        <Field label="Category" htmlFor="admin-product-category">
          <select
            id="admin-product-category"
            className="select"
            value={form.category}
            onChange={update("category")}
            required
          >
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Price (USD)" htmlFor="admin-product-price">
          <input
            id="admin-product-price"
            className="input"
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={update("price")}
            required
          />
        </Field>
        <Field label="Quantity" htmlFor="admin-product-quantity">
          <input
            id="admin-product-quantity"
            className="input"
            type="number"
            min="0"
            step="1"
            value={form.quantity}
            onChange={update("quantity")}
            required
          />
        </Field>
        <Field label="Delivery time" htmlFor="admin-product-delivery">
          <input
            id="admin-product-delivery"
            className="input"
            placeholder="3-5 days"
            value={form.deliveryTime}
            onChange={update("deliveryTime")}
            required
          />
        </Field>
        <Field label="Status" htmlFor="admin-product-status">
          <select
            id="admin-product-status"
            className="select"
            value={form.status}
            onChange={update("status")}
          >
            {PRODUCT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </Field>
        <div className="span-2">
          <Field label="Product information" htmlFor="admin-product-info">
            <textarea
              id="admin-product-info"
              className="textarea"
              value={form.productInfo}
              onChange={update("productInfo")}
              required
            />
          </Field>
        </div>
      </div>

      {product?.images?.length ? (
        <div>
          <span className="field-label">Current images</span>
          <div className="row" style={{ marginTop: 8 }}>
            {product.images.map((image, index) => {
              const publicId = image?.public_id || String(image);
              const url = image?.url || image;

              return (
                <label
                  key={`${publicId}-${index}`}
                  className="checkbox-row"
                  style={{
                    border: "1px solid var(--line)",
                    borderRadius: 10,
                    padding: 8,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={deleteImages.includes(publicId)}
                    onChange={() => toggleDelete(publicId)}
                  />
                  <img
                    src={url}
                    alt=""
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 7,
                      objectFit: "cover",
                    }}
                  />
                  <span className="small">Remove</span>
                </label>
              );
            })}
          </div>
        </div>
      ) : null}

      <Field
        label={product ? "Add more images" : "Product images"}
        htmlFor="admin-product-images"
        hint="JPEG, PNG, or WebP. Up to 5 images total."
      >
        <input
          id="admin-product-images"
          className="input"
          type="file"
          accept="image/*"
          multiple
          onChange={(event) =>
            setFiles(Array.from(event.target.files || []))
          }
        />
      </Field>

      {files.length ? (
        <div className="small muted">
          Selected: {files.map((file) => file.name).join(", ")}
        </div>
      ) : null}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "Saving…" : product ? "Save changes" : "Create product"}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function OrdersPanel({ onNotice, onChanged }) {
  const [orders, setOrders] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);

    const query = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (status) query.set("status", status);

    apiFetch(`/api/admin/orders?${query.toString()}`)
      .then((data) => {
        if (!active) return;
        setOrders(data?.data || []);
        setAnalytics(data?.analytics || null);
        setPagination(data?.pagination || null);
      })
      .catch((error) => {
        if (active) onNotice({ type: "error", message: getErrorMessage(error) });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, status, version, onNotice]);

  async function updateOrder(order, field, value) {
    setBusyId(order._id);

    try {
      const data = await apiFetch(`/api/admin/orders/${order._id}`, {
        method: "PATCH",
        body: { [field]: value },
      });

      setOrders((current) =>
        current.map((item) => (item._id === order._id ? data.data : item)),
      );
      onNotice({ type: "success", message: "Order updated." });
      onChanged();
    } catch (error) {
      onNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="admin-grid">
      <div className="stat-grid">
        <StatCard
          label="Orders today"
          value={analytics?.daily?.current ?? 0}
          hint={`${changeLabel(analytics?.daily?.change)} vs yesterday`}
        />
        <StatCard
          label="This week"
          value={analytics?.weekly?.current ?? 0}
          hint={`${changeLabel(analytics?.weekly?.change)} vs last week`}
        />
        <StatCard
          label="This month"
          value={analytics?.monthly?.current ?? 0}
          hint={`${changeLabel(analytics?.monthly?.change)} vs last month`}
        />
        <StatCard
          label="All-time orders"
          value={analytics?.allTime ?? 0}
          hint="Across every status"
          tone="success"
        />
      </div>

      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <h2>Order management</h2>
            <p>Update fulfillment and payment status from the table.</p>
          </div>
          <select
            className="select"
            style={{ maxWidth: 180 }}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Filter orders by status"
          >
            <option value="">All statuses</option>
            {ORDER_STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <PageLoader label="Loading orders…" />
        ) : (
          <TableShell
            empty={<div className="table-empty">No orders found.</div>}
          >
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Fulfillment</th>
                <th>Placed</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id}>
                  <td className="cell-strong mono">
                    #{String(order._id).slice(-8)}
                  </td>
                  <td className="cell-muted">
                    {order.user?.name || order.user?.email || "Customer"}
                  </td>
                  <td>{formatCurrency(order.total)}</td>
                  <td>
                    <select
                      className="select"
                      style={{ minWidth: 110, padding: "6px 28px 6px 9px" }}
                      value={order.paymentStatus}
                      onChange={(event) =>
                        updateOrder(order, "paymentStatus", event.target.value)
                      }
                      disabled={busyId === order._id}
                    >
                      {PAYMENT_STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ minWidth: 120, padding: "6px 28px 6px 9px" }}
                      value={order.orderStatus}
                      onChange={(event) =>
                        updateOrder(order, "orderStatus", event.target.value)
                      }
                      disabled={busyId === order._id}
                    >
                      {ORDER_STATUSES.map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="cell-muted">{formatDateTime(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}

        {pagination && pagination.totalPages > 1 ? (
          <div className="pagination">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={!pagination.hasPrevPage}
            >
              Previous
            </button>
            <span>
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                setPage((value) => Math.min(pagination.totalPages, value + 1))
              }
              disabled={!pagination.hasNextPage}
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

function UsersPanel({ currentUser, onNotice, onChanged }) {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);

    apiFetch(`/api/admin/users?page=${page}&limit=20`)
      .then((data) => {
        if (!active) return;
        setUsers(data?.data || []);
        setPagination(data?.pagination || null);
      })
      .catch((error) => {
        if (active) onNotice({ type: "error", message: getErrorMessage(error) });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, version, onNotice]);

  async function updateRole(user, userRole) {
    setBusyId(user._id);

    try {
      const data = await apiFetch(`/api/admin/users/${user._id}`, {
        method: "PATCH",
        body: { userRole },
      });
      setUsers((current) =>
        current.map((item) =>
          item._id === user._id
            ? { ...item, ...(data?.data?.user || { userRole }) }
            : item,
        ),
      );
      onNotice({ type: "success", message: "User role updated." });
      onChanged();
    } catch (error) {
      onNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusyId("");
    }
  }

  async function deleteUser(user) {
    if (
      !window.confirm(
        `Delete ${user.name || user.email}? Their account and session will be removed.`,
      )
    ) {
      return;
    }

    setBusyId(user._id);

    try {
      await apiFetch(`/api/admin/users/${user._id}`, { method: "DELETE" });
      onNotice({ type: "success", message: "User deleted." });
      setVersion((value) => value + 1);
      onChanged();
    } catch (error) {
      onNotice({ type: "error", message: getErrorMessage(error) });
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <div>
          <h2>Customers and administrators</h2>
          <p>Manage roles and remove accounts when necessary.</p>
        </div>
        <Badge tone="neutral">{pagination?.totalItems ?? users.length} total</Badge>
      </div>

      {loading ? (
        <PageLoader label="Loading customers…" />
      ) : (
        <TableShell
          empty={<div className="table-empty">No customers found.</div>}
        >
          <thead>
            <tr>
              <th>Customer</th>
              <th>Email</th>
              <th>Verified</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((customer) => (
              <tr key={customer._id}>
                <td>
                  <div className="row" style={{ flexWrap: "nowrap" }}>
                    {customer.avatar ? (
                      <img
                        className="table-thumb"
                        src={customer.avatar}
                        alt=""
                      />
                    ) : (
                      <span className="avatar avatar-sm avatar-fallback">
                        {customer.name?.charAt(0)?.toUpperCase() || "?"}
                      </span>
                    )}
                    <span className="cell-strong">{customer.name}</span>
                  </div>
                </td>
                <td className="cell-muted">{customer.email}</td>
                <td>
                  <Badge tone={customer.isVerified ? "success" : "warning"}>
                    {customer.isVerified ? "verified" : "unverified"}
                  </Badge>
                </td>
                <td>
                  <select
                    className="select"
                    style={{ minWidth: 92, padding: "6px 28px 6px 9px" }}
                    value={customer.userRole}
                    onChange={(event) => updateRole(customer, event.target.value)}
                    disabled={busyId === customer._id}
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="cell-muted">{formatDateTime(customer.createdAt)}</td>
                <td>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => deleteUser(customer)}
                      disabled={
                        busyId === customer._id ||
                        customer._id === currentUser._id
                      }
                      title={
                        customer._id === currentUser._id
                          ? "You cannot delete your own account here"
                          : "Delete user"
                      }
                      aria-label={`Delete ${customer.email}`}
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}

      {pagination && pagination.totalPages > 1 ? (
        <div className="pagination">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={!pagination.hasPrevPage}
          >
            Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              setPage((value) => Math.min(pagination.totalPages, value + 1))
            }
            disabled={!pagination.hasNextPage}
          >
            Next
          </button>
        </div>
      ) : null}
    </section>
  );
}

function ErrorsPanel({ onNotice }) {
  const [errors, setErrors] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);

    apiFetch("/api/admin/errors?limit=50&sort=newest")
      .then((data) => {
        if (!active) return;
        setErrors(data?.errors || []);
        setTotal(data?.total || 0);
      })
      .catch((error) => {
        if (active) onNotice({ type: "error", message: getErrorMessage(error) });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [version, onNotice]);

  async function deleteError(errorLog) {
    if (!window.confirm("Delete this error log?")) return;

    try {
      await apiFetch(`/api/admin/errors/${errorLog._id}`, {
        method: "DELETE",
      });
      onNotice({ type: "success", message: "Error log deleted." });
      if (selected?._id === errorLog._id) setSelected(null);
      setVersion((value) => value + 1);
    } catch (error) {
      onNotice({ type: "error", message: getErrorMessage(error) });
    }
  }

  return (
    <div className="admin-grid">
      <section className="admin-section">
        <div className="admin-section-head">
          <div>
            <h2>Critical error logs</h2>
            <p>Unexpected server errors captured by the API wrapper.</p>
          </div>
          <Badge tone="neutral">{total} total</Badge>
        </div>

        {loading ? (
          <PageLoader label="Loading error logs…" />
        ) : (
          <TableShell
            empty={
              <EmptyState
                icon={<ShieldIcon size={24} />}
                title="No critical errors"
                description="That is a good sign. Unexpected server errors will appear here."
              />
            }
          >
            <thead>
              <tr>
                <th>Message</th>
                <th>Path</th>
                <th>Status</th>
                <th>When</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {errors.map((errorLog) => (
                <tr key={errorLog._id}>
                  <td className="cell-strong" style={{ maxWidth: 280 }}>
                    <span
                      style={{
                        display: "block",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {errorLog.message}
                    </span>
                  </td>
                  <td className="cell-muted mono">
                    {errorLog.method} {errorLog.path}
                  </td>
                  <td>
                    <Badge tone={errorLog.statusCode >= 500 ? "danger" : "warning"}>
                      {errorLog.statusCode || 500}
                    </Badge>
                  </td>
                  <td className="cell-muted">
                    {formatDateTime(errorLog.createdAt)}
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setSelected(errorLog)}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => deleteError(errorLog)}
                        aria-label="Delete error log"
                      >
                        <TrashIcon size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </section>

      {selected ? (
        <section className="admin-section">
          <div className="admin-section-head">
            <div>
              <h2>{selected.message}</h2>
              <p>
                {selected.method} {selected.path} · {formatDateTime(selected.createdAt)}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setSelected(null)}
            >
              Close
            </button>
          </div>

          <div
            className="mono"
            style={{
              overflowX: "auto",
              whiteSpace: "pre-wrap",
              border: "1px solid var(--line)",
              borderRadius: 12,
              background: "#0b1220",
              color: "#e2e8f0",
              padding: 16,
              fontSize: 11.5,
              lineHeight: 1.6,
            }}
          >
            {selected.stack || "No stack trace captured."}
          </div>
        </section>
      ) : null}
    </div>
  );
}
