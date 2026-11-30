"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { apiFetch, getCartCount } from "@/lib/client";

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const refresh = useCallback(async () => {
    setLoading(true);

    try {
      const data = await apiFetch("/api/account/profile");
      setUser(data?.data?.user || null);
    } catch (error) {
      if (error.status !== 401 && error.status !== 403) {
        console.error("Could not load session:", error.message);
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiFetch("/api/products/cart");
      setCartCount(getCartCount(data?.cart));
    } catch (error) {
      if (error.status !== 401 && error.status !== 403 && error.status !== 404) {
        console.error("Could not load cart:", error.message);
      }
      setCartCount(0);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout");
    } finally {
      setUser(null);
      setCartCount(0);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (user) {
      refreshCart();
    } else {
      setCartCount(0);
    }
  }, [user, refreshCart]);

  const value = useMemo(
    () => ({
      user,
      loading,
      cartCount,
      refresh,
      refreshCart,
      setCartCount,
      logout,
    }),
    [user, loading, cartCount, refresh, refreshCart, logout],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error("useSession must be used inside a SessionProvider");
  }

  return context;
}
