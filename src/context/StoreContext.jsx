'use client';

import { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { SAMPLE_BOOKS } from '../data/catalog.js';

const StoreContext = createContext(null);

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => readStorage('ma_cart', []));
  const [wishlist, setWishlist] = useState(() => readStorage('ma_wishlist', []));

  useEffect(() => {
    try {
      localStorage.setItem('ma_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('ma_wishlist', JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  const addToCart = (bookId, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === bookId);
      if (existing) {
        return prev.map((item) =>
          item.id === bookId ? { ...item, qty: item.qty + qty } : item
        );
      }
      return [...prev, { id: bookId, qty }];
    });
  };

  const updateCartQty = (bookId, qty) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== bookId));
      return;
    }
    setCart((prev) => prev.map((item) => (item.id === bookId ? { ...item, qty } : item)));
  };

  const removeFromCart = (bookId) => {
    setCart((prev) => prev.filter((item) => item.id !== bookId));
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = (bookId) => {
    setWishlist((prev) =>
      prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [...prev, bookId]
    );
  };

  const removeFromWishlist = (bookId) => {
    setWishlist((prev) => prev.filter((id) => id !== bookId));
  };

  const value = useMemo(() => {
    const cartItems = cart
      .map((item) => {
        const book = SAMPLE_BOOKS.find((b) => b.id === item.id);
        return book ? { ...item, book } : null;
      })
      .filter(Boolean);

    const wishlistBooks = wishlist
      .map((id) => SAMPLE_BOOKS.find((b) => b.id === id))
      .filter(Boolean);

    const cartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);
    const cartTotal = cartItems.reduce((sum, i) => sum + i.book.price * i.qty, 0);
    const cartMrpTotal = cartItems.reduce((sum, i) => sum + i.book.mrp * i.qty, 0);

    return {
      cartItems,
      wishlistBooks,
      cartCount,
      wishlistCount: wishlistBooks.length,
      cartTotal,
      cartSavings: Math.max(0, cartMrpTotal - cartTotal),
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      isInWishlist: (id) => wishlist.includes(id),
      toggleWishlist,
      removeFromWishlist,
    };
  }, [cart, wishlist]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
