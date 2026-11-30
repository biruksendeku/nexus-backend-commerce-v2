"use client";

import { useEffect, useState } from "react";

import { formatCurrency, getProductImage } from "@/lib/client";
import {
  CloseIcon,
  HeartIcon,
  MinusIcon,
  PlusIcon,
  TruckIcon,
} from "./icons.jsx";
import { StatusBadge } from "./ui.jsx";

export default function ProductModal({ product, onClose, onAdd, onWishlist }) {
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [wishlisting, setWishlisting] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    function handleKey(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!product) return null;

  const images = Array.isArray(product.images) && product.images.length
    ? product.images.map((image) => image?.url || image)
    : ["/images/default-product-image.jpg"];

  const soldOut = product.status === "out of stock" || product.quantity <= 0;

  async function handleAdd() {
    setAdding(true);

    try {
      const added = await onAdd(product, quantity);
      if (added !== false) onClose();
    } finally {
      setAdding(false);
    }
  }

  async function handleWishlist() {
    setWishlisting(true);

    try {
      await onWishlist(product);
    } finally {
      setWishlisting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal product-modal" role="dialog" aria-modal="true">
        <button
          type="button"
          className="modal-close icon-button"
          onClick={onClose}
          aria-label="Close product details"
        >
          <CloseIcon />
        </button>

        <div className="product-modal-media">
          <img
            src={images[activeImage] || images[0]}
            alt={product.name}
            onError={(event) => {
              event.currentTarget.src = "/images/default-product-image.jpg";
            }}
          />

          {images.length > 1 ? (
            <div className="thumbnail-row">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={`thumbnail ${index === activeImage ? "is-active" : ""}`}
                  onClick={() => setActiveImage(index)}
                  aria-label={`Show image ${index + 1}`}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="product-modal-body">
          <div className="product-modal-meta">
            <span className="eyebrow">{product.category}</span>
            <StatusBadge status={product.status} />
          </div>

          <h2>{product.name}</h2>
          <div className="product-modal-price">{formatCurrency(product.price)}</div>
          <p className="product-modal-info">{product.productInfo}</p>

          <div className="product-facts">
            <div>
              <TruckIcon size={18} />
              <span>
                <strong>Delivery</strong>
                {product.deliveryTime || "Calculated at checkout"}
              </span>
            </div>
            <div>
              <span className="fact-dot" />
              <span>
                <strong>Availability</strong>
                {soldOut ? "Out of stock" : `${product.quantity} units ready to ship`}
              </span>
            </div>
          </div>

          <div className="product-modal-buy">
            <div className="quantity-control">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                <MinusIcon />
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((value) => Math.min(product.quantity || 1, value + 1))
                }
                disabled={quantity >= (product.quantity || 1)}
                aria-label="Increase quantity"
              >
                <PlusIcon />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAdd}
              disabled={adding || soldOut}
            >
              {adding ? "Adding…" : "Add to cart"}
            </button>

            <button
              type="button"
              className="icon-button"
              onClick={handleWishlist}
              disabled={wishlisting}
              aria-label="Add to wishlist"
            >
              <HeartIcon size={19} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
