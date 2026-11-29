import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  getDocs,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "./AuthContext";
import { ensureProductsSeededInFirestore } from "../lib/seedProducts";

export interface CartItem {
  id: string;
  userId?: string;
  title: string;
  price: number;
  priceNote: string;
  image?: string;
  requiresAccount: boolean;
  quantity: number;
  slot?: string;
}

interface CartContextType {
  items: CartItem[];
  totalCount: number;
  totalAmount: number;
  loadingCart: boolean;
  addItem: (item: Omit<CartItem, "quantity" | "userId">) => Promise<void>;
  updateQuantity: (id: string, delta: number) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);
const GUEST_STORAGE_KEY = "joyu_guest_cart_v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loadingCart, setLoadingCart] = useState(true);

  // Peuplement automatique de la collection 'products' dans Firestore
  useEffect(() => {
    ensureProductsSeededInFirestore().catch(() => {});
  }, []);

  // Écoute temps réel du panier Firestore pour l'utilisateur connecté
  useEffect(() => {
    if (!user) {
      setLoadingCart(false);
      try {
        const saved = localStorage.getItem(GUEST_STORAGE_KEY);
        setItems(saved ? JSON.parse(saved) : []);
      } catch {
        setItems([]);
      }
      return;
    }

    setLoadingCart(true);
    const cartCol = collection(db, "users", user.uid, "cart");

    const unsubscribe = onSnapshot(
      cartCol,
      (snapshot) => {
        const loaded: CartItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: user.uid,
            title: data.title || "",
            price: Number(data.price) || 0,
            priceNote: data.priceNote || "TTC",
            image: data.image || "",
            requiresAccount: data.requiresAccount !== false,
            quantity: Number(data.quantity) || 1,
            slot: data.slot || undefined,
          };
        });
        setItems(loaded);
        setLoadingCart(false);
      },
      () => {
        setLoadingCart(false);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const addItem = async (newItem: Omit<CartItem, "quantity" | "userId">) => {
    const existing = items.find((i) => i.id === newItem.id);
    const nextQty = existing ? existing.quantity + 1 : 1;

    if (user) {
      const itemRef = doc(db, "users", user.uid, "cart", newItem.id);
      await setDoc(
        itemRef,
        {
          id: newItem.id,
          userId: user.uid,
          title: newItem.title,
          price: Number(newItem.price),
          priceNote: newItem.priceNote || "TTC",
          image: newItem.image || "",
          requiresAccount: newItem.requiresAccount,
          quantity: nextQty,
          slot: newItem.slot || existing?.slot || null,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      const updated = existing
        ? items.map((i) =>
            i.id === newItem.id
              ? { ...i, quantity: nextQty, slot: newItem.slot || i.slot }
              : i
          )
        : [...items, { ...newItem, quantity: 1 }];
      setItems(updated);
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(updated));
    }
  };

  const updateQuantity = async (id: string, delta: number) => {
    const existing = items.find((i) => i.id === id);
    if (!existing) return;

    const nextQty = existing.quantity + delta;
    if (nextQty <= 0) {
      await removeItem(id);
      return;
    }

    if (user) {
      const itemRef = doc(db, "users", user.uid, "cart", id);
      await setDoc(
        itemRef,
        { quantity: nextQty, updatedAt: serverTimestamp() },
        { merge: true }
      );
    } else {
      const updated = items.map((i) =>
        i.id === id ? { ...i, quantity: nextQty } : i
      );
      setItems(updated);
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(updated));
    }
  };

  const removeItem = async (id: string) => {
    if (user) {
      await deleteDoc(doc(db, "users", user.uid, "cart", id));
    } else {
      const updated = items.filter((i) => i.id !== id);
      setItems(updated);
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(updated));
    }
  };

  const clearCart = async () => {
    if (user) {
      const cartCol = collection(db, "users", user.uid, "cart");
      const snap = await getDocs(cartCol);
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    } else {
      setItems([]);
      localStorage.removeItem(GUEST_STORAGE_KEY);
    }
  };

  const totalCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalAmount = Number(
    items.reduce((acc, item) => acc + item.price * item.quantity, 0).toFixed(2)
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        totalAmount,
        loadingCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart doit être utilisé dans un CartProvider");
  return ctx;
}