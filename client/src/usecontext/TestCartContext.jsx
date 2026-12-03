import { createContext, useContext, useState, useEffect, useMemo } from 'react';

const TestCartContext = createContext(null);
const STORAGE_KEY = 'medone_test_cart_v1';

export function TestCartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const addToCart = (test) => {
    if (!test || !test.id) return;
    setCart((prev) => {
      if (prev.some((t) => String(t.id) === String(test.id))) return prev;
      return [
        ...prev,
        {
          id: test.id,
          name: test.name,
          short_name: test.short_name || test.name,
          price: Number(test.price) || 0,
          turnaround: test.turnaround || '',
        },
      ];
    });
  };

  const addManyToCart = (tests) => {
    if (!Array.isArray(tests)) return;
    setCart((prev) => {
      const existing = new Set(prev.map((t) => String(t.id)));
      const next = [...prev];
      for (const test of tests) {
        if (!test || !test.id || existing.has(String(test.id))) continue;
        existing.add(String(test.id));
        next.push({
          id: test.id,
          name: test.name,
          short_name: test.short_name || test.name,
          price: Number(test.price) || 0,
          turnaround: test.turnaround || '',
        });
      }
      return next;
    });
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((t) => String(t.id) !== String(id)));
  };

  const toggleCart = (test) => {
    if (!test || !test.id) return;
    setCart((prev) => {
      const exists = prev.some((t) => String(t.id) === String(test.id));
      if (exists) return prev.filter((t) => String(t.id) !== String(test.id));
      return [
        ...prev,
        {
          id: test.id,
          name: test.name,
          short_name: test.short_name || test.name,
          price: Number(test.price) || 0,
          turnaround: test.turnaround || '',
        },
      ];
    });
  };

  const clearCart = () => setCart([]);

  const isInCart = (id) => cart.some((t) => String(t.id) === String(id));

  const totalPrice = useMemo(
    () => cart.reduce((sum, item) => sum + (Number(item.price) || 0), 0),
    [cart]
  );

  const value = {
    cart,
    addToCart,
    addManyToCart,
    removeFromCart,
    toggleCart,
    clearCart,
    isInCart,
    totalPrice,
    count: cart.length,
  };

  return <TestCartContext.Provider value={value}>{children}</TestCartContext.Provider>;
}

export function useTestCart() {
  const ctx = useContext(TestCartContext);
  if (!ctx) throw new Error('useTestCart must be used within TestCartProvider');
  return ctx;
}
