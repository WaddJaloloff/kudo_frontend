import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import { toast } from "sonner";
import { useLang } from "./LangContext";

export interface CartItem {
  /** Qator kaliti: `${id}:${mashina_turi}` — bitta mahsulotning har bir turi alohida qator */
  key: string;
  id: number;
  nomi: string;
  asosiy_rasm: string | null;
  soni: number;
  avtomobillar: string[];
  mashina_turi?: string;
  narx?: number | null;
}

interface CartContextType {
  items: CartItem[];
  totalCount: number;
  totalSum: number;
  /** Savatdagi barcha mahsulotlar narxi ma'lummi */
  allPriced: boolean;
  addToCart: (item: Omit<CartItem, "soni">) => void;
  removeFromCart: (key: string) => void;
  updateQty: (key: string, delta: number) => void;
  clearCart: () => void;
  /** Mahsulotning savatdagi jami soni (barcha turlari) */
  qtyForProduct: (id: number) => number;
  /** Telegram botga o'tishdan oldin chaqiriladi — bot tasdiqlagach savat avtomatik bo'shaydi */
  startCheckout: (token: string) => void;
  /** Savat oynasi ochiqmi (bir nechta tugmadan boshqariladi) */
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  /** Oxirgi qo'shish vaqti — "qo'shildi" animatsiyasi uchun */
  lastAdded: number;
  /** Bot orqali buyurtma tasdiqlandi — bosh sahifaga qaytish kerak */
  orderDone: boolean;
  ackOrderDone: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = "kudo_cart";
const PENDING_KEY = "kudo_pending_checkout";
const PENDING_TTL_MS = 24 * 60 * 60 * 1000;

interface PendingCheckout {
  token: string;
  at: number;
}

const readPending = (): PendingCheckout | null => {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY) || "null");
    if (!p?.token || Date.now() - p.at > PENDING_TTL_MS) return null;
    return p;
  } catch {
    return null;
  }
};

const writePending = (p: PendingCheckout | null) => {
  try {
    if (p) localStorage.setItem(PENDING_KEY, JSON.stringify(p));
    else localStorage.removeItem(PENDING_KEY);
  } catch {
      /* e'tiborsiz */
    }
};

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed: Partial<CartItem>[] = saved ? JSON.parse(saved) : [];
      // Eski formatdagi savat qatorlarini moslash
      return parsed
        .filter((i) => typeof i.id === "number" && (i.soni ?? 0) > 0)
        .map((i) => ({
          key: i.key ?? `${i.id}:${i.mashina_turi ?? ""}`,
          id: i.id as number,
          nomi: i.nomi ?? "",
          asosiy_rasm: i.asosiy_rasm ?? null,
          soni: i.soni as number,
          avtomobillar: i.avtomobillar ?? [],
          mashina_turi: i.mashina_turi,
          narx: i.narx ?? null,
        }));
    } catch {
      return [];
    }
  });
  const [pending, setPending] = useState<PendingCheckout | null>(readPending);
  const { t } = useLang();
  const [cartOpen, setCartOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState(0);
  const [orderDone, setOrderDone] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* e'tiborsiz */
    }
  }, [items]);

  // Bot orqali tasdiqlanganini tekshirish: sahifa ochilganda, qaytib kelganda va har 5 soniyada
  useEffect(() => {
    if (!pending) return;
    let stopped = false;

    const check = async () => {
      if (stopped || document.visibilityState === "hidden") return;
      if (Date.now() - pending.at > PENDING_TTL_MS) {
        writePending(null);
        setPending(null);
        return;
      }
      try {
        const res = await fetch(`/api/checkout/${encodeURIComponent(pending.token)}/`);
        if (res.status === 404) {
          writePending(null);
          setPending(null);
          return;
        }
        if (!res.ok) return;
        const { holat } = await res.json();
        if (holat === "qoralama") return;
        if (holat !== "bekor_qilindi") {
          // tasdiqlandi — savat bo'shatiladi va bosh sahifaga qaytiladi
          setItems([]);
          setCartOpen(false);
          setOrderDone(true);
        }
        writePending(null);
        setPending(null);
      } catch {
      /* e'tiborsiz */
    }
    };

    check();
    const timer = window.setInterval(check, 5000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [pending]);

  const totalCount = items.reduce((s, i) => s + i.soni, 0);
  const totalSum = items.reduce((s, i) => s + (i.narx ?? 0) * i.soni, 0);
  const allPriced = items.every((i) => i.narx != null && i.narx > 0);

  const addToCart = (item: Omit<CartItem, "soni">) => {
    setLastAdded(Date.now());
    toast.success(t.added, {
      id: "cart-added",
      description: item.mashina_turi ? `${item.nomi} · ${item.mashina_turi}` : item.nomi,
      duration: 2200,
      action: { label: t.viewCart, onClick: () => setCartOpen(true) },
    });
    setItems((prev) => {
      const existing = prev.find((i) => i.key === item.key);
      if (existing) {
        return prev.map((i) => (i.key === item.key ? { ...i, ...item, soni: i.soni + 1 } : i));
      }
      return [...prev, { ...item, soni: 1 }];
    });
  };

  const removeFromCart = (key: string) => setItems((prev) => prev.filter((i) => i.key !== key));

  const updateQty = (key: string, delta: number) => {
    if (delta > 0) setLastAdded(Date.now());
    setItems((prev) =>
      prev
        .map((i) => (i.key === key ? { ...i, soni: Math.min(1000, i.soni + delta) } : i))
        .filter((i) => i.soni > 0)
    );
  };

  const qtyForProduct = useCallback(
    (id: number) => items.filter((i) => i.id === id).reduce((s, i) => s + i.soni, 0),
    [items]
  );

  const startCheckout = (token: string) => {
    const p = { token, at: Date.now() };
    writePending(p);
    setPending(p);
  };

  const clearCart = () => setItems([]);

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        totalSum,
        allPriced,
        addToCart,
        removeFromCart,
        updateQty,
        clearCart,
        qtyForProduct,
        startCheckout,
        cartOpen,
        setCartOpen,
        lastAdded,
        orderDone,
        ackOrderDone: () => setOrderDone(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
};
