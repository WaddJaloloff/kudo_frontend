import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Loader2, Search, Send, Trash2, X } from "lucide-react";
import { Ariza, Birlik, Katalog as KatalogT, Mahsulot, api, chegirmaFoizi, som, tg, tokenOl } from "./api";
import { ChegirmaBanner, Lightbox, Rasm } from "./ui";

type Tanlov = Record<number, { birlik: Birlik; soni: number }>;

const savatKalit = () => `kudo_optom_savat_${tokenOl().slice(0, 6)}`;

const qatorSumma = (m: Mahsulot, t?: { birlik: Birlik; soni: number }) =>
  t ? t.soni * (t.birlik === "pachka" ? m.pachka_narx : m.narx_dona) : 0;

export const Katalog = ({ katalog, onYuborildi }: { katalog: KatalogT; onYuborildi: (a: Ariza) => void }) => {
  const [qidiruv, setQidiruv] = useState("");
  const [tanlov, setTanlov] = useState<Tanlov>(() => {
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

  useEffect(() => localStorage.setItem(savatKalit(), JSON.stringify(tanlov)), [tanlov]);

  const byId = useMemo(() => new Map(katalog.mahsulotlar.map((m) => [m.id, m])), [katalog]);
  const royxat = useMemo(() => {
    const q = qidiruv.trim().toLowerCase();
    return q ? katalog.mahsulotlar.filter((m) => m.nomi.toLowerCase().includes(q)) : katalog.mahsulotlar;
  }, [katalog, qidiruv]);

  const tanlanganlar = Object.entries(tanlov)
    .map(([id, t]) => ({ m: byId.get(Number(id)), t }))
    .filter((x): x is { m: Mahsulot; t: { birlik: Birlik; soni: number } } => !!x.m && x.t.soni > 0);
  const summa = tanlanganlar.reduce((s, x) => s + qatorSumma(x.m, x.t), 0);
  const foiz = chegirmaFoizi(summa, katalog.chegirmalar);
  const chegirma = Math.floor((summa * foiz) / 100);

  const ozgartir = (m: Mahsulot, patch: Partial<{ birlik: Birlik; soni: number }>) =>
    setTanlov((old) => {
      const eski = old[m.id] || { birlik: (m.pachka_soni > 1 ? "pachka" : "dona") as Birlik, soni: 0 };
      const yangi = { ...eski, ...patch };
      const n = { ...old };
      if (yangi.soni > 0 || patch.birlik) n[m.id] = yangi;
      else delete n[m.id];
      return n;
    });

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

  return (
    <div className="pb-48">
      <ChegirmaBanner pogonalar={katalog.chegirmalar} summa={summa} />

      {/* Qidiruv */}
      <div className="sticky top-14 z-20 bg-gray-50 px-3 pt-3 pb-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input value={qidiruv} onChange={(e) => setQidiruv(e.target.value)} placeholder="Mahsulot nomini yozing..."
            className="w-full h-12 pl-10 pr-10 rounded-xl border-2 border-gray-200 focus:border-primary outline-none text-base bg-white" />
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
        {royxat.map((m) => {
          const t = tanlov[m.id];
          const birlik: Birlik = t?.birlik || (m.pachka_soni > 1 ? "pachka" : "dona");
          const tanlangan = !!t && t.soni > 0;
          return (
            <div key={m.id}
              className={`grid grid-cols-[60px_1fr_84px_76px] border-b border-gray-200 last:border-b-0 ${tanlangan ? "bg-green-50" : ""}`}>
              <div className="p-1 border-r border-gray-200 flex items-center justify-center">
                <Rasm src={m.rasm} nomi={m.nomi} size={52} onOpen={() => setRasm(m)} />
              </div>
              <div className="p-2 border-r border-gray-200 min-w-0 select-none">
                <div className="text-[14px] font-semibold leading-snug break-words">{m.nomi}</div>
                <div className="text-[12px] text-gray-600 mt-0.5">
                  {birlik === "pachka"
                    ? <>{som(m.pachka_narx)} / pachka <span className="text-gray-400">({m.pachka_soni} dona)</span></>
                    : <>{som(m.narx_dona)} / dona</>}
                </div>
                {tanlangan && <div className="text-[12px] font-bold text-green-700 mt-0.5">= {som(qatorSumma(m, t))}</div>}
              </div>
              <div className="p-1 border-r border-gray-200 flex flex-col justify-center gap-1">
                {m.pachka_soni > 1 ? (["pachka", "dona"] as Birlik[]).map((b) => (
                  <button key={b} onClick={() => ozgartir(m, { birlik: b })}
                    className={`h-8 rounded-md text-[13px] font-semibold border ${birlik === b ? "bg-primary text-white border-primary" : "bg-white text-gray-600 border-gray-300"}`}>
                    {b}
                  </button>
                )) : <div className="text-center text-[13px] text-gray-600">dona</div>}
              </div>
              <div className="p-1 flex items-center">
                <input
                  type="number" inputMode="numeric" min={0} placeholder="0"
                  value={t?.soni || ""}
                  onChange={(e) => ozgartir(m, { soni: Math.max(0, Math.min(100000, parseInt(e.target.value || "0", 10) || 0)), birlik })}
                  onFocus={(e) => e.target.select()}
                  className={`w-full h-12 text-center text-lg font-bold rounded-md border-2 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none focus:border-primary ${tanlangan ? "border-green-500 bg-white" : "border-gray-200 bg-gray-50"}`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom sheet */}
      {ochiq && <div className="fixed inset-0 bg-black/40 z-30" onClick={() => { setOchiq(false); setTasdiq(false); }} />}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white rounded-t-2xl shadow-[0_-4px_24px_rgba(0,0,0,.15)] border-t">
        <button onClick={() => setOchiq(!ochiq)} className="w-full flex flex-col items-center pt-2 pb-1" aria-label="Ro'yxatni ochish">
          <span className="w-12 h-1.5 rounded-full bg-gray-300" />
          <span className="text-[12px] text-gray-500 flex items-center gap-1 mt-1">
            {ochiq ? <><ChevronDown className="w-4 h-4" /> Yopish</> : <><ChevronUp className="w-4 h-4" /> Tanlanganlarni ko'rish ({tanlanganlar.length})</>}
          </span>
        </button>

        {ochiq && (
          <div className="max-h-[50vh] overflow-y-auto px-4 border-b">
            {tanlanganlar.length === 0 && <p className="text-center text-gray-500 py-6">Hali hech narsa tanlanmadi. Jadvalda «Soni» ga son yozing.</p>}
            {tanlanganlar.map(({ m, t }) => (
              <div key={m.id} className="flex items-center gap-3 py-2 border-b last:border-b-0">
                <Rasm src={m.rasm} nomi={m.nomi} size={40} onOpen={() => setRasm(m)} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{m.nomi}</div>
                  <div className="text-[13px] text-gray-600">{t.soni} {t.birlik} = <b>{som(qatorSumma(m, t))}</b></div>
                </div>
                <button onClick={() => ozgartir(m, { soni: 0 })} aria-label="O'chirish"
                  className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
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
        )}

        <div className="px-4 pt-2 pb-4" style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
          <div className="flex justify-between text-[15px]"><span className="text-gray-600">Jami:</span><span className="font-semibold">{som(summa)}</span></div>
          {foiz > 0 && (
            <div className="flex justify-between text-[15px] text-green-700"><span>Chegirma {foiz}%:</span><span className="font-semibold">− {som(chegirma)}</span></div>
          )}
          <div className="flex justify-between text-lg font-extrabold mt-0.5"><span>To'lanadi:</span><span>{som(summa - chegirma)}</span></div>
          {xato && <p className="text-red-600 text-sm mt-1">{xato}</p>}
          {!tasdiq ? (
            <button disabled={!tanlanganlar.length} onClick={() => { setTasdiq(true); setOchiq(true); }}
              className="mt-2 w-full h-14 rounded-xl bg-primary text-white text-lg font-bold flex items-center justify-center gap-2 disabled:bg-gray-300 active:scale-[.98]">
              <Send className="w-5 h-5" /> Ariza yuborish
            </button>
          ) : (
            <div className="mt-2">
              <p className="text-center text-[15px] font-semibold mb-2">Arizani yuborasizmi? ({tanlanganlar.length} xil mahsulot)</p>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setTasdiq(false)} className="h-14 rounded-xl border-2 border-gray-300 text-lg font-bold">Yo'q</button>
                <button onClick={yubor} disabled={yuborilmoqda}
                  className="h-14 rounded-xl bg-green-600 text-white text-lg font-bold flex items-center justify-center gap-2 disabled:opacity-60">
                  {yuborilmoqda && <Loader2 className="w-5 h-5 animate-spin" />} Ha, yuborish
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
