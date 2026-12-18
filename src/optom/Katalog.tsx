import { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { ChevronUp, Loader2, Search, Send, Trash2, X } from "lucide-react";
import { Ariza, Birlik, Katalog as KatalogT, Mahsulot, api, chegirmaFoizi, sanaMatn, som, tg, tokenOl } from "./api";
import { ChegirmaBanner, Lightbox, Rasm, keyingiPogona, mln, useSorov } from "./ui";

type Tanlov = { birlik: Birlik; soni: number };
type Tanlovlar = Record<number, Tanlov>;

const savatKalit = () => `kudo_optom_savat_${tokenOl().slice(0, 6)}`;
const standartBirlik = (m: Mahsulot): Birlik => (m.pachka_soni > 1 ? "pachka" : "dona");
const qatorSumma = (m: Mahsulot, t?: Tanlov) =>
  t ? t.soni * (t.birlik === "pachka" ? m.pachka_narx : m.narx_dona) : 0;

/** "Yaqin" — keyingi pog'onagacha uning 30% idan kam qolgan bo'lsa. */
const YAQIN_ULUSH = 0.3;

const Qator = memo(function Qator({ m, t, onOzgar, onRasm }: {
  m: Mahsulot; t?: Tanlov;
  onOzgar: (m: Mahsulot, patch: Partial<Tanlov>) => void;
  onRasm: (m: Mahsulot) => void;
}) {
  const birlik = t?.birlik || standartBirlik(m);
  const tanlangan = !!t && t.soni > 0;
  return (
    <div className={`grid grid-cols-[60px_1fr_84px_76px] border-b border-gray-200 last:border-b-0 transition-colors duration-200 ${tanlangan ? "bg-green-50" : "bg-white"}`}>
      <div className="p-1 border-r border-gray-200 flex items-center justify-center">
        <Rasm src={m.rasm} nomi={m.nomi} size={52} onOpen={() => onRasm(m)} />
      </div>
      <div className="p-2 border-r border-gray-200 min-w-0 select-none">
        <div className="text-[14px] font-semibold leading-snug break-words">{m.nomi}</div>
        {m.pachka_soni > 1 && (
          <div className="inline-block mt-1 px-1.5 py-0.5 rounded bg-gray-900 text-white text-[11px] font-bold whitespace-nowrap">
            1 pachka = {m.pachka_soni} dona
          </div>
        )}
        {m.omborda === false && (
          <div className="inline-block mt-1 ml-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-bold">
            {m.keladi_sana ? <>Omborda yo'q, {sanaMatn(m.keladi_sana)}da keladi</> : <>Omborda yo'q</>}
          </div>
        )}
        <div className="text-[12px] text-gray-600 mt-0.5">
          {birlik === "pachka" ? <>{som(m.pachka_narx)} / pachka</> : <>{som(m.narx_dona)} / dona</>}
        </div>
        {tanlangan && (
          <div className="text-[12px] font-bold text-green-700">
            = {som(qatorSumma(m, t))}
            {t!.birlik === "pachka" && m.pachka_soni > 1 && <span className="font-medium text-gray-500"> ({t!.soni * m.pachka_soni} dona)</span>}
          </div>
        )}
      </div>
      <div className="p-1 border-r border-gray-200 flex flex-col justify-center gap-1">
        {m.pachka_soni > 1 ? (["pachka", "dona"] as Birlik[]).map((b) => (
          <button key={b} onClick={() => onOzgar(m, { birlik: b })}
            className={`h-8 rounded-md text-[13px] font-semibold border transition-colors duration-150 active:scale-95 ${birlik === b ? "bg-primary text-white border-primary" : "bg-white text-gray-600 border-gray-300"}`}>
            {b}
          </button>
        )) : <div className="text-center text-[13px] text-gray-600">dona</div>}
      </div>
      <div className="p-1 flex items-center">
        <input
          type="number" inputMode="numeric" min={0} placeholder="0"
          value={t?.soni || ""}
          onChange={(e) => onOzgar(m, { soni: Math.max(0, Math.min(100000, parseInt(e.target.value || "0", 10) || 0)), birlik })}
          onFocus={(e) => e.target.select()}
          className={`w-full h-12 text-center text-lg font-bold rounded-md border-2 outline-none transition-colors focus:border-primary [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${tanlangan ? "border-green-500 bg-white" : "border-gray-200 bg-gray-50"}`}
        />
      </div>
    </div>
  );
});

export const Katalog = ({ katalog, onYuborildi }: { katalog: KatalogT; onYuborildi: (a: Ariza) => void }) => {
  const [qidiruv, setQidiruv] = useState("");
  const kechQidiruv = useDeferredValue(qidiruv);
  const [tanlov, setTanlov] = useState<Tanlovlar>(() => {
    try {
      return JSON.parse(localStorage.getItem(savatKalit()) || "{}");
    } catch {
      return {};
    }
  });
  const [rasm, setRasm] = useState<Mahsulot | null>(null);
  const [ochiq, setOchiq] = useState(false);
  const [tasdiq, setTasdiq] = useState(false);
  const [izoh, setIzoh] = useState("");
  const [yuborilmoqda, setYuborilmoqda] = useState(false);
  const [xato, setXato] = useState("");
  const sora = useSorov();

  useEffect(() => {
    const t = setTimeout(() => localStorage.setItem(savatKalit(), JSON.stringify(tanlov)), 300);
    return () => clearTimeout(t);
  }, [tanlov]);

  const byId = useMemo(() => new Map(katalog.mahsulotlar.map((m) => [m.id, m])), [katalog]);
  const royxat = useMemo(() => {
    const q = kechQidiruv.trim().toLowerCase();
    return q ? katalog.mahsulotlar.filter((m) => m.nomi.toLowerCase().includes(q)) : katalog.mahsulotlar;
  }, [katalog, kechQidiruv]);

  const tanlanganlar = useMemo(() => Object.entries(tanlov)
    .map(([id, t]) => ({ m: byId.get(Number(id)), t }))
    .filter((x): x is { m: Mahsulot; t: Tanlov } => !!x.m && x.t.soni > 0), [tanlov, byId]);
  const summa = tanlanganlar.reduce((s, x) => s + qatorSumma(x.m, x.t), 0);
  const foiz = chegirmaFoizi(summa, katalog.chegirmalar);
  const chegirma = Math.floor((summa * foiz) / 100);
  const { keyingi, qoldi, progress } = keyingiPogona(katalog.chegirmalar, summa);
  const yaqin = !!keyingi && summa > 0 && qoldi <= keyingi.min_summa * YAQIN_ULUSH;

  const ozgartir = useCallback((m: Mahsulot, patch: Partial<Tanlov>) =>
    setTanlov((old) => {
      const eski = old[m.id] || { birlik: standartBirlik(m), soni: 0 };
      const yangi = { ...eski, ...patch };
      const n = { ...old };
      if (yangi.soni > 0 || patch.birlik) n[m.id] = yangi;
      else delete n[m.id];
      return n;
    }), []);
  const rasmOch = useCallback((m: Mahsulot) => setRasm(m), []);

  const yubor = async () => {
    setYuborilmoqda(true);
    setXato("");
    try {
      const a = await api.yuborish(
        tanlanganlar.map(({ m, t }) => ({ mahsulot_id: m.id, birlik: t.birlik, soni: t.soni })), izoh.trim());
      tg()?.HapticFeedback?.notificationOccurred("success");
      setTanlov({});
      setIzoh("");
      setTasdiq(false);
      setOchiq(false);
      onYuborildi(a);
    } catch (e) {
      setXato((e as Error).message);
    } finally {
      setYuborilmoqda(false);
    }
  };

  const yop = () => { setOchiq(false); setTasdiq(false); };

  return (
    <div className={yaqin ? "pb-44" : "pb-36"}>
      <ChegirmaBanner pogonalar={katalog.chegirmalar} summa={summa} />

      {/* Qidiruv — yopishqoq */}
      <div className="sticky top-12 z-20 bg-gray-50/95 backdrop-blur px-3 pt-2 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input value={qidiruv} onChange={(e) => setQidiruv(e.target.value)} placeholder="Mahsulot qidirish..."
            type="search" enterKeyHint="search"
            className="w-full h-11 pl-10 pr-10 rounded-xl border-2 border-gray-200 focus:border-primary outline-none text-base bg-white shadow-sm transition-colors [&::-webkit-search-cancel-button]:hidden" />
          {qidiruv && (
            <button onClick={() => setQidiruv("")} aria-label="Tozalash"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Jadval */}
      <div className="mx-3 bg-white border border-gray-300 rounded-lg overflow-hidden">
        <div className="grid grid-cols-[60px_1fr_84px_76px] bg-gray-100 border-b border-gray-300 text-[12px] font-bold text-gray-600 uppercase">
          <div className="p-2 border-r border-gray-300">Rasm</div>
          <div className="p-2 border-r border-gray-300">Mahsulot</div>
          <div className="p-2 border-r border-gray-300 text-center">Birlik</div>
          <div className="p-2 text-center">Soni</div>
        </div>
        {royxat.length === 0 && <div className="p-6 text-center text-gray-500">Hech narsa topilmadi</div>}
        {royxat.map((m) => <Qator key={m.id} m={m} t={tanlov[m.id]} onOzgar={ozgartir} onRasm={rasmOch} />)}
      </div>

      {/* Bottom sheet */}
      <div onClick={yop}
        className={`fixed inset-0 bg-black/40 z-30 transition-opacity duration-300 ${ochiq ? "opacity-100" : "opacity-0 pointer-events-none"}`} />
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white rounded-t-2xl shadow-[0_-4px_24px_rgba(0,0,0,.15)] border-t">
        <button onClick={() => (ochiq ? yop() : setOchiq(true))} className="w-full flex flex-col items-center pt-1.5" aria-label="Ro'yxatni ochish">
          <span className="w-10 h-1 rounded-full bg-gray-300" />
          <span className="text-[12px] text-gray-500 flex items-center gap-1 mt-0.5">
            <ChevronUp className={`w-4 h-4 transition-transform duration-300 ${ochiq ? "rotate-180" : ""}`} />
            {ochiq ? "Yopish" : `Tanlanganlarni ko'rish (${tanlanganlar.length})`}
          </span>
        </button>

        <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${ochiq ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
          <div className="overflow-hidden">
            <div className="max-h-[45vh] overflow-y-auto overscroll-contain px-4 border-b">
              {tanlanganlar.length === 0 && <p className="text-center text-gray-500 py-6">Hali hech narsa tanlanmadi. Jadvalda «Soni» ga son yozing.</p>}
              {tanlanganlar.map(({ m, t }) => (
                <div key={m.id} className="flex items-center gap-3 py-2 border-b last:border-b-0">
                  <Rasm src={m.rasm} nomi={m.nomi} size={40} onOpen={() => setRasm(m)} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">{m.nomi}</div>
                    <div className="text-[13px] text-gray-600">
                      {t.soni} {t.birlik}{t.birlik === "pachka" && m.pachka_soni > 1 ? ` (${t.soni * m.pachka_soni} dona)` : ""} = <b>{som(qatorSumma(m, t))}</b>
                    </div>
                  </div>
                  <button onClick={async () => { if (await sora(`«${m.nomi}» ni haqiqatan o'chirmoqchimisiz?`, "O'chirish")) ozgartir(m, { soni: 0 }); }} aria-label="O'chirish"
                    className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center active:scale-95">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
              {tanlanganlar.length > 0 && (
                <textarea value={izoh} onChange={(e) => setIzoh(e.target.value)} rows={2}
                  placeholder="Izoh (ixtiyoriy): masalan, qachon kerakligi"
                  className="w-full my-3 p-3 rounded-xl border-2 border-gray-200 text-base outline-none focus:border-primary" />
              )}
            </div>
          </div>
        </div>

        <div className="px-4 pt-1" style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }}>
          {yaqin && keyingi && (
            <div className="mb-1.5 rounded-lg bg-gradient-to-r from-amber-300 to-orange-400 text-black px-3 py-1 animate-in slide-in-from-bottom-2 fade-in duration-300">
              <div className="text-[13px] font-extrabold leading-tight">
                Yana {som(qoldi)} — <span className="text-primary">{keyingi.foiz}% chegirma</span>!
              </div>
              <div className="h-1 mt-1 rounded-full bg-black/15 overflow-hidden">
                <div className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
          {foiz > 0 && (
            <div className="flex justify-between text-[14px] text-green-700">
              <span>Chegirma {foiz}%:</span>
              <span className="font-semibold tabular-nums whitespace-nowrap"><span className="text-gray-600 font-normal">{som(summa).replace(" so'm", "")}</span> − {som(chegirma)}</span>
            </div>
          )}
          {xato && <p className="text-red-600 text-sm mt-1">{xato}</p>}
          {!tasdiq ? (
            <div className="flex items-center gap-3 mt-1">
              <div className="flex-1 min-w-0 leading-tight">
                <div className="text-[12px] text-gray-500">To'lanadi</div>
                <div className="text-[19px] font-extrabold tabular-nums whitespace-nowrap">{som(summa - chegirma)}</div>
              </div>
              <button disabled={!tanlanganlar.length} onClick={() => { setTasdiq(true); setOchiq(true); }}
                className="shrink-0 h-12 px-4 rounded-xl bg-primary text-white text-[16px] font-bold flex items-center gap-2 disabled:bg-gray-300 active:scale-[.98] transition-transform">
                <Send className="w-5 h-5" /> Yuborish
              </button>
            </div>
          ) : (
            <div className="mt-1 animate-in fade-in duration-200">
              <div className="flex justify-between text-lg font-extrabold"><span>To'lanadi:</span><span className="tabular-nums">{som(summa - chegirma)}</span></div>
              <p className="text-center text-[15px] font-semibold my-2">Arizani yuborasizmi? ({tanlanganlar.length} xil mahsulot)</p>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setTasdiq(false)} className="h-12 rounded-xl border-2 border-gray-300 text-lg font-bold active:scale-[.98]">Yo'q</button>
                <button onClick={yubor} disabled={yuborilmoqda}
                  className="h-12 rounded-xl bg-green-600 text-white text-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[.98]">
                  {yuborilmoqda && <Loader2 className="w-5 h-5 animate-spin" />} Yuborish
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {rasm?.rasm && <Lightbox src={rasm.rasm} nomi={rasm.nomi} onClose={() => setRasm(null)} />}
    </div>
  );
};
