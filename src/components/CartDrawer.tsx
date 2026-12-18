import { useEffect, useRef, useState, useCallback } from "react";
import { ShoppingCart, Plus, Minus, Trash2, X, Loader2 } from "lucide-react";
import telegramLogo from "@/assets/telegram-logo.png";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCart } from "@/context/CartContext";
import { useLang } from "@/context/LangContext";
import { formatSom } from "@/lib/product";

declare global {
  interface Window {
    ym?: (id: number, action: string, url: string) => void;
  }
}

interface CartDrawerProps {
  /** "catalog" — red icon on solid white bg (for red header in Products page)
   *  default  — white icon on white/15 translucent bg (for hero / dark backgrounds) */
  variant?: "catalog";
}

export const CartDrawer = ({ variant }: CartDrawerProps) => {
  const { items, totalCount, totalSum, allPriced, updateQty, removeFromCart, clearCart, startCheckout,
    cartOpen: open, setCartOpen: setOpen } = useCart();
  const { t } = useLang();
  const [checkingOut, setCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [bounce, setBounce] = useState(false);
  const prevCount = useRef(totalCount);
  // Did we push /cart to history?
  const pushedCart = useRef(false);
  // Skip history.back() when explicitly navigating away (e.g. "Place order")
  const skipBack = useRef(false);

  useEffect(() => {
    if (totalCount > prevCount.current) {
      setBounce(false);
      requestAnimationFrame(() => {
        setBounce(true);
        const tid = setTimeout(() => setBounce(false), 650);
        return () => clearTimeout(tid);
      });
    }
    prevCount.current = totalCount;
  }, [totalCount]);

  // Brauzerning "Orqaga" tugmasi savatni yopadi
  const handlePopState = useCallback(() => {
    if (pushedCart.current) {
      pushedCart.current = false;
      setOpen(false);
    }
  }, [setOpen]);

  useEffect(() => {
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [handlePopState]);

  // Savat ochilganda URL /cart bo'ladi (sahifa yangilansa ham savat ochiladi), yopilganda qaytadi
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    if (open) {
      if (window.location.pathname !== "/cart") {
        window.history.pushState({ cart: true }, "", "/cart");
        pushedCart.current = true;
      }
      if (typeof window.ym === "function") {
        window.ym(113708440, "hit", window.location.href);
      }
    } else {
      if (window.location.pathname === "/cart" && !skipBack.current) {
        if (pushedCart.current) window.history.back();
        else window.history.replaceState(null, "", "/products");
      }
      pushedCart.current = false;
      skipBack.current = false;
    }
  }, [open]);

  const handleOpenChange = (isOpen: boolean) => setOpen(isOpen);

  const missingCar = items.some((i) => i.avtomobillar.length > 0 && !i.mashina_turi);

  /** Savatni qoralama buyurtma sifatida saqlab, Telegram botga o'tkazadi */
  const checkoutInTelegram = async () => {
    if (missingCar) {
      setCheckoutError(t.carTypeRequired);
      return;
    }
    setCheckoutError(null);
    setCheckingOut(true);
    try {
      const res = await fetch("/api/checkout/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mahsulotlar: items.map((i) => ({ id: i.id, soni: i.soni, mashina_turi: i.mashina_turi || "" })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.bot_url) {
        setCheckoutError(data?.detail || t.checkoutError);
        return;
      }
      if (typeof window.ym === "function") {
        window.ym(113708440, "reachGoal", "telegram_checkout");
      }
      startCheckout(data.token);
      // Botdan qaytganda /cart emas, bosh sahifa ochilsin
      skipBack.current = true;
      window.history.replaceState(null, "", "/");
      window.location.href = data.bot_url;
    } catch {
      setCheckoutError(t.checkoutError);
    } finally {
      setCheckingOut(false);
    }
  };

  const isCatalog = variant === "catalog";

  return (
    <>
      <style>{`
        @keyframes cartBadgePop {
          0%   { transform: scale(1); }
          25%  { transform: scale(1.5); }
          55%  { transform: scale(0.85); }
          80%  { transform: scale(1.15); }
          100% { transform: scale(1); }
        }
        .cart-badge-pop {
          animation: cartBadgePop 0.55s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
        }
        /* Hide the default shadcn SheetContent close button */
        .cart-drawer-content > button.absolute {
          display: none !important;
        }
      `}</style>
      <Sheet open={open} onOpenChange={handleOpenChange}>
        <SheetTrigger asChild>
          <button
            className={`relative rounded-full transition-colors ${
              isCatalog
                ? "p-2 bg-white hover:bg-white/90"
                : "p-2.5 bg-white/15 hover:bg-white/25"
            }`}
          >
            <ShoppingCart
              className={
                isCatalog
                  ? "h-5 w-5 text-primary"
                  : "h-5 w-5 text-white"
              }
            />
            {totalCount > 0 && (
              <span
                className={`absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center font-bold shadow-md ${bounce ? "cart-badge-pop" : ""}`}
              >
                {totalCount > 99 ? "99+" : totalCount}
              </span>
            )}
          </button>
        </SheetTrigger>

        <SheetContent
          side="right"
          className="cart-drawer-content w-full sm:max-w-md flex flex-col bg-background border-border p-0"
        >
          {/* Header with custom close button on RIGHT */}
          <SheetHeader className="border-b border-border px-5 py-4 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShoppingCart className="h-5 w-5 text-primary shrink-0" />
                <SheetTitle className="text-foreground leading-none">{t.cart}</SheetTitle>
                {totalCount > 0 && (
                  <span className="text-sm font-normal text-muted-foreground whitespace-nowrap shrink-0">
                    — {t.itemCount(totalCount)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {items.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 hover:bg-red-100 hover:border-red-300 transition-colors px-2.5 py-1.5 rounded-lg"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t.clearCart}
                  </button>
                )}
                <SheetClose asChild>
                  <button className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-accent transition-colors text-muted-foreground hover:text-foreground">
                    <X className="h-4 w-4" />
                  </button>
                </SheetClose>
              </div>
            </div>
          </SheetHeader>

          {items.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center p-8">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center">
                <ShoppingCart className="h-8 w-8 text-muted-foreground/40" />
              </div>
              <p className="font-semibold text-foreground">{t.cartEmpty}</p>
              <p className="text-sm text-muted-foreground">{t.cartEmptyDesc}</p>
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto px-4 pt-0 pb-3 space-y-2.5">
                {items.map((item) => {
                  const priced = item.narx != null && item.narx > 0;
                  return (
                    <div key={item.key} className="flex gap-3 p-3 rounded-xl border border-border bg-card">
                      <div className="w-16 h-16 rounded-lg bg-secondary flex-shrink-0 overflow-hidden flex items-center justify-center">
                        {item.asosiy_rasm ? (
                          <img src={item.asosiy_rasm} alt={item.nomi} loading="lazy" className="w-full h-full object-contain" />
                        ) : (
                          <ShoppingCart className="h-6 w-6 text-muted-foreground/40" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-2">
                          <p className="flex-1 text-sm font-semibold text-foreground line-clamp-2 leading-tight">{item.nomi}</p>
                          <button
                            onClick={() => removeFromCart(item.key)}
                            aria-label={t.clearCart}
                            className="text-muted-foreground hover:text-destructive transition-colors h-7 w-7 -mt-1 -mr-1 rounded-lg hover:bg-destructive/10 flex items-center justify-center flex-shrink-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        {item.mashina_turi && (
                          <span className="inline-block mt-1 rounded-full bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 text-[10px] font-semibold">
                            {item.mashina_turi}
                          </span>
                        )}
                        {item.avtomobillar.length > 0 && !item.mashina_turi && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">{t.carTypeRequired}</p>
                        )}
                        <div className="flex items-end justify-between gap-2 mt-2">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => updateQty(item.key, -1)}
                              className="h-7 w-7 rounded-lg border border-border flex items-center justify-center hover:bg-red-50 hover:border-red-300 transition-colors"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="text-sm font-bold text-foreground w-6 text-center tabular-nums">{item.soni}</span>
                            <button
                              onClick={() => updateQty(item.key, 1)}
                              className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center hover:bg-primary/90 transition-colors"
                            >
                              <Plus className="h-3 w-3 text-white" />
                            </button>
                          </div>
                          {priced && (
                            <div className="text-right leading-tight">
                              {item.soni > 1 && (
                                <p className="text-[11px] text-muted-foreground tabular-nums">
                                  {formatSom(item.narx)} × {item.soni}
                                </p>
                              )}
                              <p className="text-sm font-extrabold text-foreground tabular-nums">
                                {formatSom((item.narx ?? 0) * item.soni)}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-border px-4 py-4 shrink-0 space-y-3">
                {totalSum > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{t.total}</span>
                    <span className="text-lg font-extrabold text-foreground">
                      {formatSom(totalSum)}
                      {!allPriced && <span className="text-xs font-normal text-muted-foreground"> +</span>}
                    </span>
                  </div>
                )}
                {checkoutError && (
                  <p className="text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {checkoutError}
                  </p>
                )}
                <button
                  className="w-full flex items-center justify-center gap-2 bg-[#229ED9] text-white font-bold py-3.5 rounded-xl text-base hover:bg-[#1c8cc2] active:scale-[0.98] transition-all shadow-lg shadow-[#229ED9]/25 disabled:opacity-70"
                  onClick={checkoutInTelegram}
                  disabled={checkingOut}
                >
                  {checkingOut ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <img src={telegramLogo} alt="" aria-hidden="true" className="w-6 h-6" />
                  )}
                  {t.checkoutTelegram}
                </button>
                <p className="text-xs text-center text-muted-foreground">{t.checkoutHint}</p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
};
