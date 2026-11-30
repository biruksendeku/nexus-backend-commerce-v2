"use client";

import { useState } from "react";

import { formatCurrency, getProductImage } from "@/lib/client";
import { HeartIcon, PlusIcon } from "./icons.jsx";
import { StatusBadge } from "./ui.jsx";

export default function ProductCard({ product, onOpen, onAdd, onWishlist }) {
  const [adding, setAdding] = useState(false);
  const [wishlisting, setWishlisting] = useState(false);

  async function handleAdd(event) {
    event.stopPropagation();
    setAdding(true);

    try {
      await onAdd(product, 1);
    } finally {
      setAdding(false);
    }
  }

  async function handleWishlist(event) {
    event.stopPropagation();
    setWishlisting(true);

    try {
      await onWishlist(product);
    } finally {
      setWishlisting(false);
    }
  }

  const soldOut = product.status === "out of stock" || product.quantity <= 0;

  return (
    <article className="product-card">
      <button
        type="button"
        className="product-media"
        onClick={() => onOpen(product)}
        aria-label={`View ${product.name}`}
      >
        <img
          src={getProductImage(product)}
          alt={product.name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.src = "/images/default-product-image.jpg";
          }}
        />
        <span className="product-category">{product.category}</span>
        <span className="product-view">View details</span>
      </button>

      <div className="product-body">
        <div className="product-meta">
          <span>{product.deliveryTime || "Delivery available"}</span>
          <StatusBadge status={product.status} />
        </div>

        <button
          type="button"
          className="product-name-button"
          onClick={() => onOpen(product)}
        >
          {product.name}
        </button>

        <p className="product-info">{product.productInfo}</p>

        <div className="product-bottom">
          <div>
            <div className="product-price">{formatCurrency(product.price)}</div>
            <div className="product-stock">
              {soldOut ? "Currently unavailable" : `${product.quantity} in stock`}
            </div>
          </div>

          <div className="product-actions">
            <button
              type="button"
              className="icon-button"
              onClick={handleWishlist}
              disabled={wishlisting}
              aria-label={`Add ${product.name} to wishlist`}
              title="Add to wishlist"
            >
              <HeartIcon size={17} />
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleAdd}
              disabled={adding || soldOut}
            >
              <PlusIcon size={15} />
              {adding ? "Adding…" : "Add"}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
