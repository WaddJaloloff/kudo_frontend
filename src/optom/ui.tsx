import { useEffect } from "react";
import { ClipboardList, ImageOff, LogOut, X } from "lucide-react";
import kudoLogo from "@/assets/kudo.png";
import { Chegirma, som } from "./api";

/** Rasm ustiga bosilganda to'liq ekranda kattalashtirib ko'rsatadi. */
export const Lightbox = ({ src, nomi, onClose }: { src: string; nomi: string; onClose: () => void }) => {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col" onClick={onClose}>
      <div className="flex items-center justify-between p-3 text-white">
        <span className="text-base font-semibold pr-4 line-clamp-2">{nomi}</span>
        <button aria-label="Yopish" className="shrink-0 w-12 h-12 rounded-full bg-white/15 flex items-center justify-center">
          <X className="w-7 h-7" />
        </button>
      </div>
      <div className="flex-1 flex items-center justify-center p-2">
        <img src={src} alt={nomi} className="max-w-full max-h-full object-contain" />
      </div>
      <p className="text-center text-white/60 text-sm pb-6">Yopish uchun istalgan joyga bosing</p>
    </div>
  );
};

export const Rasm = ({ src, nomi, onOpen, size = 56 }: { src: string | null; nomi: string; onOpen?: () => void; size?: number }) =>
  src ? (
    <button type="button" onClick={onOpen} className="block shrink-0 rounded-md overflow-hidden border bg-white"
      style={{ width: size, height: size }} aria-label={`${nomi} rasmini kattalashtirish`}>
      <img src={src} alt={nomi} loading="lazy" className="w-full h-full object-cover" />
    </button>
  ) : (
    <div className="shrink-0 rounded-md border bg-gray-50 flex items-center justify-center text-gray-300"
      style={{ width: size, height: size }}>
      <ImageOff className="w-5 h-5" />
    </div>
  );

export const Navbar = ({
  ism, onArizalar, onChiqish, kutilmoqda, faol,
}: { ism: string; onArizalar: () => void; onChiqish: () => void; kutilmoqda: number; faol: "katalog" | "arizalar" }) => (
  <header className="sticky top-0 z-30 bg-primary text-white shadow">
    <div className="flex items-center gap-2 px-3 h-14">
      <div className="flex-1 min-w-0 leading-tight">
        <div className="flex items-center gap-1.5">
          <img src={kudoLogo} alt="KUDO" className="h-4 w-auto brightness-0 invert" />
          <span className="text-[11px] font-bold uppercase tracking-wider opacity-90">optom</span>
        </div>
        <div className="text-[13px] font-semibold truncate mt-0.5">{ism}</div>
      </div>
      <button onClick={onArizalar}
        className={`relative shrink-0 flex items-center gap-1.5 h-10 px-3 rounded-lg text-sm font-semibold ${faol === "arizalar" ? "bg-white text-primary" : "bg-white/15"}`}>
        <ClipboardList className="w-5 h-5" />
        Arizalarim
        {kutilmoqda > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-amber-400 text-black text-xs font-bold flex items-center justify-center animate-pulse">
            {kutilmoqda}
          </span>
        )}
      </button>
      <button onClick={onChiqish} aria-label="Chiqish" className="shrink-0 h-10 w-10 rounded-lg bg-white/15 flex items-center justify-center">
        <LogOut className="w-5 h-5" />
      </button>
    </div>
  </header>
);

const mln = (n: number) => `${(n / 1_000_000).toLocaleString("ru-RU")} mln`;

/** Chegirma banneri: pog'onalar va keyingi pog'onagacha qancha qolgani. */
export const ChegirmaBanner = ({ pogonalar, summa }: { pogonalar: Chegirma[]; summa: number }) => {
  if (!pogonalar.length) return null;
  const tartib = [...pogonalar].sort((a, b) => a.min_summa - b.min_summa);
  const joriy = tartib.filter((p) => summa >= p.min_summa).pop();
  const keyingi = tartib.find((p) => summa < p.min_summa);
  return (
    <div className="mx-3 mt-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black p-3 shadow-sm">
      <div className="text-[15px] font-extrabold mb-2">🎁 Ko'p olsangiz — chegirma!</div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${tartib.length}, minmax(0, 1fr))` }}>
        {tartib.map((p) => {
          const bu = joriy?.min_summa === p.min_summa;
          return (
            <div key={p.min_summa}
              className={`rounded-lg text-center py-1.5 ${bu ? "bg-white ring-2 ring-black" : "bg-white/40"}`}>
              <div className="text-xl font-black leading-none">{p.foiz}%</div>
              <div className="text-[11px] font-semibold mt-0.5">{mln(p.min_summa)}+</div>
            </div>
          );
        })}
      </div>
      <div className="text-[13px] font-semibold mt-2">
        {keyingi
          ? summa > 0
            ? <>Yana <b>{som(keyingi.min_summa - summa)}</b> qo'shsangiz — <b>{keyingi.foiz}%</b> chegirma</>
            : <>{mln(keyingi.min_summa)} so'mdan ortiq xaridga <b>{keyingi.foiz}%</b> chegirma</>
          : <>✅ Sizga eng katta — <b>{joriy?.foiz}%</b> chegirma!</>}
      </div>
    </div>
  );
};

export const Spinner = () => (
  <div className="flex justify-center py-16">
    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);
