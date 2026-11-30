import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";
import { Navigation } from "swiper/modules";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Check, ShoppingCart, Plus, Minus, Copy, Share2, AlertCircle } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCart } from "@/context/CartContext";
import { useLang } from "@/context/LangContext";
import { useState, useEffect, useRef } from "react";
import type { ApiProduct } from "@/types";
import { displayFor, formatSom, lineKey, toCartItem } from "@/lib/product";

interface ProductModalProps {
  product: ApiProduct | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Rasm yuklanguncha joyi saqlanadi va markazda aylanuvchi spinner ko'rinadi */
const LoadingImage = ({ src, alt }: { src: string; alt: string }) => {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-8 h-8 border-[3px] border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`max-w-full max-h-full object-contain transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
};

/** Barcha turlarning rasmlarini oldindan yuklab qo'yish — tur almashganda darhol chiqadi */
const usePreloadImages = (product: ApiProduct) => {
  useEffect(() => {
    const urls = new Set<string>();
    product.rasmlar.forEach((r) => urls.add(r.rasm));
    product.variantlar?.forEach((v) => v.rasmlar?.forEach((r) => urls.add(r.rasm)));
    urls.forEach((u) => {
      const img = new Image();
      img.src = u;
    });
  }, [product]);
};

interface DetailsProps {
  product: ApiProduct;
  selectedCar: string | null;
  setSelectedCar: (car: string | null) => void;
}

const ProductDetails = ({ product, selectedCar, setSelectedCar }: DetailsProps) => {
  const { t } = useLang();
  const { addToCart, updateQty, items } = useCart();
  const [copied, setCopied] = useState(false);
  const [carError, setCarError] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const carSectionRef = useRef<HTMLDivElement>(null);

  usePreloadImages(product);
  const hasCars = product.avtomobillar.length > 0;
  // Har bir mashina turi savatda alohida qator
  const qtyByCar = (car: string | null) => items.find((i) => i.key === lineKey(product.id, car))?.soni ?? 0;
  const activeKey = lineKey(product.id, hasCars ? selectedCar : null);
  const activeLine = items.find((i) => i.key === activeKey);

  useEffect(() => {
    setCarError(false);
  }, [product.id]);

  const handleCarSelect = (avto: string) => {
    setSelectedCar(avto);
    setCarError(false);
  };

  const handleAddToCart = () => {
    if (hasCars && !selectedCar) {
      setCarError(true);
      setShakeKey((k) => k + 1);
      carSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    addToCart(toCartItem(product, hasCars ? selectedCar : null));
  };

  const display = displayFor(product, selectedCar);

  const productUrl = `${window.location.origin}/products?pid=${product.id}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(productUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.createElement("textarea");
      el.value = productUrl;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: display.nomi, text: display.nomi, url: productUrl });
        return;
      } catch {
      /* e'tiborsiz */
    }
    }
    handleCopy();
  };

  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  return (
    <div className="space-y-5">
      <style>{`
        @keyframes kudo-shake {
          0%,100% { transform: translateX(0); }
          15% { transform: translateX(-6px); }
          30% { transform: translateX(6px); }
          45% { transform: translateX(-5px); }
          60% { transform: translateX(5px); }
          75% { transform: translateX(-3px); }
          90% { transform: translateX(3px); }
        }
        .kudo-shake { animation: kudo-shake 0.5s ease; }
      `}</style>

      {/* Tanlangan mashina turining rasmlari (bo'lmasa — asosiy mahsulot rasmlari).
          Balandlik qat'iy — tur almashganda oyna sakramaydi, yuklanayotganda spinner ko'rinadi */}
      {display.rasmlar.length > 0 && (
        <div className="rounded-xl overflow-hidden border border-border bg-secondary/20 w-full min-w-0 h-[240px]">
          {display.rasmlar.length === 1 ? (
            <LoadingImage key={display.rasmlar[0]} src={display.rasmlar[0]} alt={display.nomi} />
          ) : (
            <Swiper key={selectedCar ?? "base"} modules={[Navigation]} navigation spaceBetween={10} slidesPerView={1} className="h-full">
              {display.rasmlar.map((src) => (
                <SwiperSlide key={src} className="!h-[240px]">
                  <LoadingImage src={src} alt={display.nomi} />
                </SwiperSlide>
              ))}
            </Swiper>
          )}
        </div>
      )}

      {carError && hasCars && (
        <div
          key={shakeKey}
          className="kudo-shake flex items-center gap-2.5 rounded-xl bg-red-50 border-2 border-red-400 px-4 py-3 text-red-700"
        >
          <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
          <p className="text-sm font-bold">{t.carTypeRequired}</p>
        </div>
      )}

      {/* Mashina turlari: tanlangani to'q rangda, savatdagilari soni bilan */}
      {hasCars && (
        <div ref={carSectionRef} className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{t.selectCarType}</p>
          <div
            key={`chips-${shakeKey}`}
            className={`flex flex-wrap gap-2 rounded-xl transition-all ${carError ? "p-2 bg-red-50/60 border border-red-200" : ""}`}
          >
            {product.avtomobillar.map((avto) => {
              const isSelected = selectedCar === avto;
              const qty = qtyByCar(avto);
              const inCart = qty > 0;
              return (
                <button
                  key={avto}
                  onClick={() => handleCarSelect(avto)}
                  className={`relative rounded-full px-3 py-1.5 text-xs font-semibold transition-all border ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-md scale-105"
                      : carError
                      ? "bg-red-50 text-red-700 border-red-300 hover:bg-red-100 hover:scale-105"
                      : "bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 hover:scale-105"
                  }`}
                >
                  {isSelected && <span className="mr-1">✓</span>}
                  {avto}
                  {inCart && (
                    <span
                      className={`ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold ${
                        isSelected ? "bg-white text-primary" : "bg-primary text-primary-foreground"
                      }`}
                    >
                      {qty}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {display.narx != null && (
        <p className="text-2xl font-extrabold text-foreground">{formatSom(display.narx)}</p>
      )}

      {display.tavsifi && <p className="text-muted-foreground leading-relaxed text-sm whitespace-pre-line">{display.tavsifi}</p>}

      {product.xususiyatlar.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-2.5">{t.features}</h4>
          <ul className="space-y-1.5">
            {product.xususiyatlar.map((f) => (
              <li key={f.id} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                {f.sarlavha}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Savat: tanlangan mashina turi uchun alohida hisoblagich */}
      <div className="space-y-2.5 pt-1">
        {activeLine ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between bg-primary/10 border border-primary/25 rounded-xl px-4 py-3">
              <button
                onClick={() => updateQty(activeKey, -1)}
                className="w-9 h-9 rounded-lg bg-white border border-border flex items-center justify-center hover:bg-red-50 hover:border-red-300 transition-colors shadow-sm"
              >
                <Minus className="w-4 h-4 text-gray-600" />
              </button>
              <div className="text-center">
                <p className="text-lg font-extrabold text-primary">{activeLine.soni}</p>
                <p className="text-xs text-muted-foreground">
                  {hasCars && selectedCar ? t.qtyForCar(selectedCar) : t.inCart}
                </p>
              </div>
              <button
                onClick={() => updateQty(activeKey, 1)}
                className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center hover:bg-primary/90 transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={handleAddToCart}
            className="flex items-center justify-center gap-2 w-full rounded-xl px-6 py-3.5 text-base font-bold bg-primary text-primary-foreground shadow-lg shadow-primary/25 hover:bg-primary/90 active:scale-[0.98] transition-all"
          >
            <ShoppingCart className="w-5 h-5" />
            {t.addToCart}
            {hasCars && selectedCar && <span className="font-semibold opacity-80">· {selectedCar}</span>}
          </button>
        )}

        {/* Copy / Share URL */}
        <div className="flex gap-2 pt-0.5">
          <button
            onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-500" />
                <span className="text-green-600">{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                {t.productLink}
              </>
            )}
          </button>
          {canShare && (
            <button
              onClick={handleShare}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              {t.share}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const ProductModal = ({ product, open, onOpenChange }: ProductModalProps) => {
  const isMobile = useIsMobile();
  const { items } = useCart();
  const [selectedCar, setSelectedCar] = useState<string | null>(null);

  // Mahsulot almashganda: savatdagi oxirgi turni yoki yagona turni tanlab qo'yish
  useEffect(() => {
    const inCart = [...items].reverse().find((i) => i.id === product?.id && i.mashina_turi)?.mashina_turi;
    const only = product?.avtomobillar.length === 1 ? product.avtomobillar[0] : null;
    setSelectedCar(inCart ?? only ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (!product) return null;
  const title = displayFor(product, selectedCar).nomi;
  const details = <ProductDetails product={product} selectedCar={selectedCar} setSelectedCar={setSelectedCar} />;

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="rounded-t-3xl bg-background border-border max-h-[90vh] overflow-y-auto px-5 pb-8 pt-5"
        >
          <SheetHeader className="text-left mb-5">
            <SheetTitle className="text-xl font-extrabold text-foreground leading-tight">
              {title}
            </SheetTitle>
            <SheetDescription className="sr-only">
              {product.nomi} haqida batafsil ma&apos;lumot
            </SheetDescription>
          </SheetHeader>
          {details}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="sm:max-w-md max-h-[85vh] overflow-hidden bg-background border-border rounded-2xl p-0">
        <div className="overflow-y-auto overflow-x-hidden max-h-[85vh] p-6">
          <DialogHeader className="text-left mb-4">
            <DialogTitle className="text-xl font-extrabold text-foreground leading-tight">
              {title}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {product.nomi} haqida batafsil ma&apos;lumot
            </DialogDescription>
          </DialogHeader>
          {details}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProductModal;
