import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useAuth } from "./AuthContext";

export const MAX_CART_ITEMS = 20;

const BorrowCartContext = createContext(null);

const storageKey = (userId) => `simpar_borrow_cart_${userId}`;

const readCart = (userId) => {
  if (!userId) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userId)) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// Keeps the archives a member wants to borrow, per account, across page
// changes and reloads. Only the fields the cart UI shows are stored.
export function BorrowCartProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [cart, setCart] = useState({ userId, items: readCart(userId) });

  // After an account switch the stored state belongs to the previous user,
  // so read the new user's cart until the next save replaces it.
  const items = useMemo(
    () => (cart.userId === userId ? cart.items : readCart(userId)),
    [cart, userId]
  );

  const save = useCallback((next) => {
    setCart({ userId, items: next });
    if (userId) localStorage.setItem(storageKey(userId), JSON.stringify(next));
  }, [userId]);

  const add = useCallback((archive) => {
    if (items.some((i) => i.id === archive.id) || items.length >= MAX_CART_ITEMS) return false;
    save([...items, {
      id: archive.id,
      title: archive.title,
      archive_number: archive.archive_number,
      year: archive.year,
      category: archive.category,
      drive_type: archive.drive_type,
    }]);
    return true;
  }, [items, save]);

  const remove = useCallback((id) => save(items.filter((i) => i.id !== id)), [items, save]);
  const removeMany = useCallback((ids) => save(items.filter((i) => !ids.includes(i.id))), [items, save]);
  const clear = useCallback(() => save([]), [save]);
  const has = useCallback((id) => items.some((i) => i.id === id), [items]);

  const value = useMemo(
    () => ({ items, add, remove, removeMany, clear, has, isFull: items.length >= MAX_CART_ITEMS }),
    [items, add, remove, removeMany, clear, has]
  );

  return <BorrowCartContext.Provider value={value}>{children}</BorrowCartContext.Provider>;
}

export const useBorrowCart = () => useContext(BorrowCartContext);
