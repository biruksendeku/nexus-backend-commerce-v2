"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import ProductCard from "@/components/product-card";
import ProductModal from "@/components/product-modal";
import { useSession } from "@/components/session-provider";
import {
  ArrowRightIcon,
  ChartIcon,
  PackageIcon,
  SearchIcon,
  ShieldIcon,
  SparkIcon,
  TruckIcon,
} from "@/components/icons";
import {
  Alert,
  EmptyState,
  PageLoader,
  SectionHeading,
  Skeleton,
  TextLink,
} from "@/components/ui";
import { apiFetch, buildQuery, getErrorMessage } from "@/lib/client";

const CATEGORIES = [
  "all",
  "clothing",
  "electronics",
  "books",
  "home",
  "sports",
  "beauty",
  "toys",
  "other",
];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "price_low", label: "Price: low to high" },
  { value: "price_high", label: "Price: high to low" },
  { value: "name_asc", label: "Name: A to Z" },
];

export default function HomePage() {
  const { user, loading, refreshCart } = useSession();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      setProducts([]);
      setPagination(null);
      return;
    }

    const controller = new AbortController();

    setLoadingProducts(true);
    setError("");

    const query = buildQuery({
      page,
      limit: 12,
      sort,
      search: submittedSearch,
      category: category === "all" ? "" : category,
    });

    apiFetch(`/api/products${query}`, { signal: controller.signal })
      .then((data) => {
        setProducts(data?.data || []);
        setPagination(data?.pagination || null);
      })
      .catch((requestError) => {
        if (requestError.name === "AbortError") return;
        setError(getErrorMessage(requestError));
      })
      .finally(() => setLoadingProducts(false));

    return () => controller.abort();
  }, [user, loading, page, sort, category, submittedSearch]);

  async function addToCart(product, quantity = 1) {
    try {
      await apiFetch(`/api/products/add-to-cart/${product._id}`, {
        method: "POST",
        body: { quantity },
      });
      await refreshCart();
      setNotice({
        type: "success",
        message: `${product.name} was added to your cart.`,
      });
      return true;
    } catch (requestError) {
      setNotice({ type: "error", message: getErrorMessage(requestError) });
      return false;
    }
  }

  async function addToWishlist(product) {
    try {
      await apiFetch(`/api/products/add-to-wishlist/${product._id}`, {
        method: "POST",
      });
      setNotice({
        type: "success",
        message: `${product.name} was added to your wishlist.`,
      });
    } catch (requestError) {
      setNotice({ type: "error", message: getErrorMessage(requestError) });
    }
  }

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSubmittedSearch(search.trim());
  }

  function chooseCategory(value) {
    setCategory(value);
    setPage(1);
  }

  const firstName = user?.name?.split(" ")[0] || "there";

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <div className="eyebrow">
              <SparkIcon size={14} /> Next.js commerce platform
            </div>
            <h1>
              {user ? (
                <>
                  Welcome back, <span className="hero-highlight">{firstName}</span>.
                  <br />
                  Find your next favorite.
                </>
              ) : (
                <>
                  Everything you need.
                  <br />
                  <span className="hero-highlight">Beautifully delivered.</span>
                </>
              )}
            </h1>
            <p className="hero-lede">
              {user
                ? "Browse the latest collection, keep your cart in sync across devices, and check out securely with Stripe."
                : "A complete storefront and API built for modern commerce — verified accounts, a live catalog, secure Stripe checkout, and a powerful admin dashboard."}
            </p>

            <div className="hero-actions">
              {user ? (
                <>
                  <a href="#catalog" className="btn btn-white btn-lg">
                    Browse the catalog
                    <ArrowRightIcon />
                  </a>
                  <Link href="/cart" className="btn btn-outline-light btn-lg">
                    View cart
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/register" className="btn btn-white btn-lg">
                    Create an account
                    <ArrowRightIcon />
                  </Link>
                  <Link href="/login" className="btn btn-outline-light btn-lg">
                    Sign in
                  </Link>
                </>
              )}
            </div>

            <div className="hero-stats">
              <div className="hero-stat">
                <strong>256-bit</strong>
                <span>session security</span>
              </div>
              <div className="hero-stat">
                <strong>Stripe</strong>
                <span>secure checkout</span>
              </div>
              <div className="hero-stat">
                <strong>24/7</strong>
                <span>order tracking</span>
              </div>
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-glow" />
            <div className="hero-chip">Live storefront</div>

            <div className="hero-panel hero-panel-main">
              <div className="hero-panel-label">Revenue this week</div>
              <div className="hero-panel-value">$18,420</div>
              <div className="hero-bars">
                {[38, 58, 46, 78, 61, 92, 72].map((height, index) => (
                  <span key={index} style={{ height: `${height}%` }} />
                ))}
              </div>
              <div className="hero-panel-note">
                <span>Mon — Sun</span>
                <span>+24.8%</span>
              </div>
            </div>

            <div className="hero-panel hero-panel-float">
              <div className="hero-float-icon">
                <PackageIcon size={20} />
              </div>
              <div>
                <strong>Order #NX-2048 confirmed</strong>
                <span>Payment captured · Preparing shipment</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="feature-strip">
          <div className="feature-item">
            <div className="feature-icon">
              <ShieldIcon size={18} />
            </div>
            <div>
              <strong>Verified accounts</strong>
              <span>Email verification and HTTP-only sessions by default.</span>
            </div>
          </div>
          <div className="feature-item">
            <div className="feature-icon">
              <TruckIcon size={18} />
            </div>
            <div>
              <strong>Fast fulfillment</strong>
              <span>Track orders from checkout to delivery in your account.</span>
            </div>
          </div>
          <div className="feature-item">
            <div className="feature-icon">
              <SparkIcon size={18} />
            </div>
            <div>
              <strong>Curated catalog</strong>
              <span>Search, filter, and sort the collection in real time.</span>
            </div>
          </div>
          <div className="feature-item">
            <div className="feature-icon">
              <ChartIcon size={18} />
            </div>
            <div>
              <strong>Owner insights</strong>
              <span>Revenue, orders, customers, and inventory in one place.</span>
            </div>
          </div>
        </div>
      </div>

      <section className="section" id="catalog">
        <div className="container">
          {notice ? (
            <Alert type={notice.type} onDismiss={() => setNotice(null)}>
              {notice.message}
            </Alert>
          ) : null}

          {loading ? (
            <PageLoader label="Loading your storefront…" />
          ) : !user ? (
            <>
              <SectionHeading
                eyebrow="Members only"
                title="Sign in to explore the collection"
                description="The catalog, cart, and order history are protected by verified accounts. Create an account or sign in to continue."
                action={
                  <Link href="/login" className="btn btn-primary">
                    Sign in to shop
                  </Link>
                }
              />

              <div className="feature-cards">
                <div className="feature-card">
                  <div className="feature-card-icon">
                    <ShieldIcon size={20} />
                  </div>
                  <h3>Private by design</h3>
                  <p>
                    Sessions are stored server-side and delivered through an
                    HTTP-only cookie, so account data stays out of reach.
                  </p>
                </div>
                <div className="feature-card">
                  <div className="feature-card-icon">
                    <PackageIcon size={20} />
                  </div>
                  <h3>One cart, everywhere</h3>
                  <p>
                    Your cart follows you across devices and survives page
                    reloads because it lives with your session.
                  </p>
                </div>
                <div className="feature-card">
                  <div className="feature-card-icon">
                    <ChartIcon size={20} />
                  </div>
                  <h3>Built to operate</h3>
                  <p>
                    Admins get a real dashboard for products, orders, customers,
                    revenue, and critical error logs.
                  </p>
                </div>
              </div>

              <div className="callout-panel">
                <div>
                  <div className="eyebrow">New here?</div>
                  <h2>Create an account in under a minute.</h2>
                  <p>
                    Verify your email, then start building your cart. Existing
                    customers can sign in with email or Google.
                  </p>
                </div>
                <div className="row">
                  <Link href="/register" className="btn btn-primary btn-lg">
                    Create account
                  </Link>
                  <Link href="/login" className="btn btn-secondary btn-lg">
                    I already have one
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <>
              <SectionHeading
                eyebrow="The collection"
                title="Find something worth keeping"
                description={
                  pagination
                    ? `${pagination.totalItems} products available across ${CATEGORIES.length - 1} categories.`
                    : "Browse the latest products in the store."
                }
                action={<TextLink href="/account">View orders</TextLink>}
              />

              <form className="catalog-toolbar" onSubmit={handleSearch}>
                <div className="search-box">
                  <SearchIcon size={17} />
                  <input
                    className="input"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products by name…"
                    aria-label="Search products"
                  />
                </div>
                <select
                  className="select"
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Sort products"
                >
                  {SORTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn btn-secondary">
                  Search
                </button>
              </form>

              <div className="category-pills">
                {CATEGORIES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`category-pill ${category === value ? "is-active" : ""}`}
                    onClick={() => chooseCategory(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>

              {error ? (
                <Alert type="error" onDismiss={() => setError("")}>
                  {error}
                </Alert>
              ) : null}

              {loadingProducts ? (
                <div className="products-grid">
                  {Array.from({ length: 8 }).map((_, index) => (
                    <div key={index} className="product-card">
                      <div className="product-media skeleton" />
                      <div className="product-body">
                        <Skeleton lines={4} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : products.length === 0 ? (
                <EmptyState
                  icon={<PackageIcon size={24} />}
                  title="No products found"
                  description="Try a different search term or category. New inventory is added regularly."
                  action={
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setSearch("");
                        setSubmittedSearch("");
                        setCategory("all");
                        setPage(1);
                      }}
                    >
                      Clear filters
                    </button>
                  }
                />
              ) : (
                <>
                  <div className="products-grid">
                    {products.map((product) => (
                      <ProductCard
                        key={product._id}
                        product={product}
                        onOpen={setSelectedProduct}
                        onAdd={addToCart}
                        onWishlist={addToWishlist}
                      />
                    ))}
                  </div>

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
                          setPage((value) =>
                            Math.min(pagination.totalPages, value + 1),
                          )
                        }
                        disabled={!pagination.hasNextPage}
                      >
                        Next
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </>
          )}
        </div>
      </section>

      {selectedProduct ? (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAdd={addToCart}
          onWishlist={addToWishlist}
        />
      ) : null}
    </>
  );
}
