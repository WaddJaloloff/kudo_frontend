import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ClipboardList, ImageOff, LogOut, X } from "lucide-react";
import kudoLogo from "@/assets/kudo.png";
import { Chegirma } from "./api";

/** Rasm ustiga bosilganda to'liq ekranda kattalashtirib ko'rsatadi. */
export const Lightbox = ({ src, nomi, onClose }: { src: string; nomi: string; onClose: () => void }) => {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col animate-in fade-in duration-200" onClick={onClose}>
      <div className="flex items-center justify-between p-3 text-white">
        <span className="text-base font-semibold pr-4 line-clamp-2">{nomi}</span>
        <button aria-label="Yopish" className="shrink-0 w-12 h-12 rounded-full bg-white/15 flex items-center justify-center">
          <X className="w-7 h-7" />
        </button>
      </div>
      <div className="flex-1 flex items-center justify-center p-2">
        <img src={src} alt={nomi} className="max-w-full max-h-full object-contain animate-in zoom-in-90 duration-200" />
      </div>
      <p className="text-center text-white/60 text-sm pb-6">Yopish uchun istalgan joyga bosing</p>
    </div>
  );
};

export const Rasm = ({ src, nomi, onOpen, size = 56 }: { src: string | null; nomi: string; onOpen?: () => void; size?: number }) =>
  src ? (
    <button type="button" onClick={onOpen} className="block shrink-0 rounded-md overflow-hidden border bg-white"
      style={{ width: size, height: size }} aria-label={`${nomi} rasmini kattalashtirish`}>
      <img src={src} alt={nomi} loading="lazy" decoding="async" className="w-full h-full object-cover" />
    </button>
  ) : (
    <div className="shrink-0 rounded-md border bg-gray-50 flex items-center justify-center text-gray-300"
      style={{ width: size, height: size }}>
      <ImageOff className="w-5 h-5" />
    </div>
  );

export const Navbar = ({
  onArizalar, onChiqish, kutilmoqda, faol,
}: { onArizalar: () => void; onChiqish: () => void; kutilmoqda: number; faol: "katalog" | "arizalar" }) => (
  <header className="sticky top-0 z-30 bg-primary text-white shadow-md">
    <div className="flex items-center gap-2 px-3 h-12">
      <div className="flex-1 min-w-0 flex items-center gap-2">
        <img src={kudoLogo} alt="KUDO" className="h-5 w-auto brightness-0 invert" />
        <span className="text-[12px] font-extrabold uppercase tracking-[.2em] border-l border-white/40 pl-2">Optom</span>
      </div>
      <button onClick={onArizalar}
        className={`relative shrink-0 flex items-center gap-1.5 h-9 px-3 rounded-lg text-sm font-semibold transition-colors active:scale-95 ${faol === "arizalar" ? "bg-white text-primary" : "bg-white/15"}`}>
        <ClipboardList className="w-5 h-5" />
        Arizalarim
        {kutilmoqda > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-amber-400 text-black text-xs font-bold flex items-center justify-center animate-pulse">
            {kutilmoqda}
          </span>
        )}
      </button>
      <button onClick={onChiqish} aria-label="Chiqish" className="shrink-0 h-9 w-9 rounded-lg bg-white/15 flex items-center justify-center active:scale-95 transition-transform">
        <LogOut className="w-5 h-5" />
      </button>
    </div>
  </header>
);

export const mln = (n: number) => `${(n / 1_000_000).toLocaleString("ru-RU")} mln`;

/** Keyingi chegirma pog'onasi va unga qancha qolgani. */
export const keyingiPogona = (pogonalar: Chegirma[], summa: number) => {
  const tartib = [...pogonalar].sort((a, b) => a.min_summa - b.min_summa);
  const joriy = tartib.filter((p) => summa >= p.min_summa).pop();
  const keyingi = tartib.find((p) => summa < p.min_summa);
  const oldingi = joriy?.min_summa || 0;
  const foiz = keyingi ? Math.min(100, Math.max(0, ((summa - oldingi) / (keyingi.min_summa - oldingi)) * 100)) : 100;
  return { tartib, joriy, keyingi, qoldi: keyingi ? keyingi.min_summa - summa : 0, progress: foiz };
};

const Shesterna = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth="5">
    <circle cx="50" cy="50" r="18" />
    <path d="M50 8v14M50 78v14M8 50h14M78 50h14M20 20l10 10M70 70l10 10M80 20L70 30M30 70L20 80" strokeLinecap="round" />
    <circle cx="50" cy="50" r="32" />
  </svg>
);

/** Chegirma banneri — KUDO uslubida: qizil + qora diagonal, shesterna naqshi. Ixcham (qidiruv birinchi ekranda ko'rinadi). */
export const ChegirmaBanner = ({ pogonalar, summa }: { pogonalar: Chegirma[]; summa: number }) => {
  if (!pogonalar.length) return null;
  const { tartib, joriy } = keyingiPogona(pogonalar, summa);
  return (
    <div className="mx-3 mt-2 relative overflow-hidden rounded-xl bg-primary text-white shadow-md">
      <div className="absolute inset-y-0 right-0 w-[30%] bg-[#141414]" style={{ clipPath: "polygon(25% 0, 100% 0, 100% 100%, 0 100%)" }}>
        <Shesterna className="absolute -right-3 -top-3 w-14 h-14 text-white/10" />
        <Shesterna className="absolute right-8 -bottom-5 w-12 h-12 text-white/10" />
      </div>
      <div className="relative px-3 py-2 flex items-center gap-3">
        <div className="shrink-0 leading-tight">
          <div className="text-[10px] font-bold uppercase tracking-[.15em] text-white/80">Optom</div>
          <div className="text-[15px] font-black">chegirma</div>
        </div>
        <div className="flex-1 flex gap-1.5">
          {tartib.map((p) => {
            const bu = joriy?.min_summa === p.min_summa;
            return (
              <div key={p.min_summa}
                className={`flex-1 rounded-lg px-1 py-1 text-center transition-all duration-300 ${bu ? "bg-white text-primary shadow" : "bg-white/15"}`}>
                <div className="text-[16px] font-black leading-none">−{p.foiz}%</div>
                <div className={`text-[10px] font-semibold mt-0.5 ${bu ? "text-gray-700" : "text-white/85"}`}>{mln(p.min_summa)}+</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const Spinner = () => (
  <div className="flex justify-center py-16">
    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

// ── «Haqiqatan ...? Ha / Yo'q» oynasi (window.confirm o'rniga — katta, tushunarli) ──
type SorovFn = (savol: string, haMatn?: string) => Promise<boolean>;
const SorovCtx = createContext<SorovFn>(async (s) => window.confirm(s));
export const useSorov = () => useContext(SorovCtx);

export const SorovProvider = ({ children }: { children: React.ReactNode }) => {
  const [holat, setHolat] = useState<{ savol: string; ha: string } | null>(null);
  const hal = useRef<(v: boolean) => void>();
  const sora = useCallback<SorovFn>((savol, ha = "Ha") => new Promise((resolve) => {
    hal.current = resolve;
    setHolat({ savol, ha });
  }), []);
  const javob = (v: boolean) => {
    hal.current?.(v);
    setHolat(null);
  };
  return (
    <SorovCtx.Provider value={sora}>
      {children}
      {holat && (
        <div className="fixed inset-0 z-[120] bg-black/50 flex items-end sm:items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => javob(false)}>
          <div className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-xl animate-in slide-in-from-bottom-4 duration-200"
            onClick={(e) => e.stopPropagation()}>
            <p className="text-lg font-bold text-center leading-snug">{holat.savol}</p>
            <div className="grid grid-cols-2 gap-3 mt-5">
              <button onClick={() => javob(false)} className="h-14 rounded-xl border-2 border-gray-300 text-lg font-bold whitespace-nowrap active:scale-[.98]">Yo'q</button>
              <button onClick={() => javob(true)} className="h-14 rounded-xl bg-primary text-white text-lg font-bold whitespace-nowrap active:scale-[.98]">{holat.ha}</button>
            </div>
          </div>
        </div>
      )}
    </SorovCtx.Provider>
  );
};
