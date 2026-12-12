import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, ChevronRight, Loader2, MessageSquare, MinusCircle, PencilLine, XCircle } from "lucide-react";
import { Ariza, ArizaQatori, ArizaQisqa, HOLAT_MIJOZ, HOLAT_RANG, api, havolaOch, som, tg } from "./api";
import { Lightbox, Rasm, Spinner, useSorov } from "./ui";

const sana = (s: string) =>
  new Date(s).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export const ArizalarRoyxati = ({ arizalar, onOch, onKatalog }: {
  arizalar: ArizaQisqa[] | null; onOch: (id: number) => void; onKatalog: () => void;
}) => {
  if (!arizalar) return <Spinner />;
  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center gap-2">
        <button onClick={onKatalog} className="h-11 px-3 rounded-lg bg-white border flex items-center gap-1 font-semibold active:scale-95">
          <ArrowLeft className="w-5 h-5" /> Orqaga
        </button>
        <h2 className="text-xl font-extrabold ml-1">Arizalarim</h2>
      </div>
      {arizalar.length === 0 && (
        <div className="text-center py-10 text-gray-500">
          Hali ariza yo'q.
          <button onClick={onKatalog} className="block mx-auto mt-4 h-12 px-6 rounded-xl bg-primary text-white font-bold">
            Mahsulot tanlash
          </button>
        </div>
      )}
      {arizalar.map((a) => (
        <button key={a.id} onClick={() => onOch(a.id)}
          className={`w-full text-left bg-white rounded-xl border-2 p-4 flex items-center gap-3 active:scale-[.99] ${a.holat === "mijozda" ? "border-amber-400 shadow-md" : a.holat === "tasdiqlandi" ? "border-violet-400" : "border-gray-200"}`}>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold">#{a.id}</span>
              <span className="text-sm text-gray-500">{sana(a.yaratilgan)}</span>
            </div>
            <span className={`inline-block mt-1 px-2.5 py-1 rounded-full text-[13px] font-bold ${HOLAT_RANG[a.holat]}`}>
              {HOLAT_MIJOZ[a.holat]}
            </span>
            <div className="text-base font-bold mt-1">{som(a.jami)}</div>
          </div>
          <ChevronRight className="w-6 h-6 text-gray-400" />
        </button>
      ))}
    </div>
  );
};

const QATOR_USLUB: Record<string, string> = {
  ozgardi: "bg-amber-50 border-l-4 border-l-amber-400",
  yangi: "bg-green-50 border-l-4 border-l-green-500",
  olib_tashlandi: "bg-red-50 border-l-4 border-l-red-500",
  "": "border-l-4 border-l-transparent",
};

const Belgi = ({ o }: { o: string }) =>
  o === "ozgardi" ? <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[11px] font-bold">O'ZGARDI</span>
    : o === "yangi" ? <span className="px-2 py-0.5 rounded bg-green-600 text-white text-[11px] font-bold">YANGI TAKLIF</span>
      : o === "olib_tashlandi" ? <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-bold">OLIB TASHLANDI</span>
        : null;

const Qator = ({ q, onRasm, onOlibTashla }: { q: ArizaQatori; onRasm: () => void; onOlibTashla?: () => void }) => {
  const tashlandi = q.ozgarish === "olib_tashlandi";
  const soniOzgardi = q.ozgarish === "ozgardi" && (q.asl_soni !== q.soni || q.asl_birlik !== q.birlik);
  const narxOzgardi = q.ozgarish === "ozgardi" && q.asl_narx_dona !== q.narx_dona;
  return (
    <div className={`flex gap-3 p-3 border-b last:border-b-0 ${QATOR_USLUB[q.ozgarish]}`}>
      <Rasm src={q.rasm} nomi={q.nomi} size={52} onOpen={onRasm} />
      <div className="flex-1 min-w-0">
        <Belgi o={q.ozgarish} />
        <div className={`text-[15px] font-semibold leading-snug ${tashlandi ? "line-through text-gray-500" : ""}`}>{q.nomi}</div>
        <div className="text-[14px] mt-0.5">
          {soniOzgardi && <span className="line-through text-gray-500 mr-2">{q.asl_soni} {q.asl_birlik}</span>}
          {tashlandi
            ? <span className="line-through text-gray-500">{q.asl_soni} {q.asl_birlik}</span>
            : <b className={soniOzgardi ? "text-amber-700" : ""}>{q.soni} {q.birlik}</b>}
          {!tashlandi && q.birlik === "pachka" && <span className="text-gray-500"> ({q.soni * q.pachka_soni} dona)</span>}
        </div>
        <div className="text-[13px] text-gray-600">
          {narxOzgardi && <span className="line-through mr-2">{som(q.asl_narx_dona)}</span>}
          <span className={narxOzgardi ? "text-amber-700 font-bold" : ""}>{som(q.narx_dona)}</span> / dona
          {!tashlandi && <b className="text-gray-900"> = {som(q.summa)}</b>}
        </div>
        {q.izoh && (
          <div className="mt-1 text-[13px] text-blue-800 bg-blue-50 rounded-md px-2 py-1 flex gap-1">
            <MessageSquare className="w-4 h-4 shrink-0 mt-0.5" /> {q.izoh}
          </div>
        )}
        {onOlibTashla && (
          <button onClick={onOlibTashla}
            className="mt-2 h-10 px-3 rounded-lg border-2 border-red-300 bg-white text-red-600 text-[14px] font-bold flex items-center gap-1.5 active:scale-95">
            <MinusCircle className="w-5 h-5" /> Kerak emas, olib tashlash
          </button>
        )}
      </div>
    </div>
  );
};

const TUSHUNTIRISH: Record<string, string> = {
  yangi: "Arizangiz qabul qilindi. Menejer ko'rib chiqib, javob yuboradi. Telegramga xabar keladi.",
  korilmoqda: "Menejer arizangizni ko'rib chiqmoqda. Javob tayyor bo'lgach Telegramga xabar keladi.",
  qaytarildi: "Izohingiz menejerga yuborildi. Arizani qayta ko'rib chiqib, sizga yuboradi.",
  mijozda: "Menejer arizangizni ko'rib chiqdi. Pastdagi ro'yxatni tekshiring va javob bering.",
  tasdiqlandi: "Ariza tasdiqlandi. Endi to'lovni amalga oshiring.",
  tolandi: "To'lov qabul qilindi. Buyurtmangiz tayyorlanmoqda.",
  yakunlandi: "Buyurtma topshirildi. Rahmat!",
  bekor: "Bu ariza bekor qilingan.",
};

export const ArizaKorinish = ({ id, onOrqaga, onYangilandi }: { id: number; onOrqaga: () => void; onYangilandi: () => void }) => {
  const [a, setA] = useState<Ariza | null>(null);
  const [xato, setXato] = useState("");
  const [band, setBand] = useState("");
  const [qaytarRejim, setQaytarRejim] = useState(false);
  const [izoh, setIzoh] = useState("");
  const [rasm, setRasm] = useState<ArizaQatori | null>(null);
  const sora = useSorov();

  const yukla = useCallback(() => api.ariza(id).then(setA).catch((e) => setXato(e.message)), [id]);
  useEffect(() => {
    yukla();
    const f = () => document.visibilityState === "visible" && yukla();
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, [yukla]);

  const amal = async (nom: "tasdiqlash" | "qaytarish" | "bekor") => {
    setBand(nom);
    setXato("");
    try {
      setA(await api.amal(id, nom, nom === "qaytarish" ? izoh : ""));
      tg()?.HapticFeedback?.notificationOccurred("success");
      setQaytarRejim(false);
      setIzoh("");
      onYangilandi();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setXato((e as Error).message);
    } finally {
      setBand("");
    }
  };

  const taklifniOlibTashla = async (q: ArizaQatori) => {
    if (!(await sora(`«${q.nomi}» taklifini haqiqatan olib tashlaysizmi?`, "Ha, olib tashlash"))) return;
    setXato("");
    try {
      setA(await api.olibTashla(id, q.id));
      tg()?.HapticFeedback?.notificationOccurred("success");
    } catch (e) {
      setXato((e as Error).message);
    }
  };

  if (!a) return xato ? <p className="p-6 text-center text-red-600">{xato}</p> : <Spinner />;
  const ozgarishlar = a.qatorlar.some((q) => q.ozgarish);
  const jamiOzgardi = a.ozgarishlar_korinadi && a.asl_jami && a.asl_jami !== a.jami;

  return (
    <div className="pb-10">
      <div className="flex items-center gap-2 px-3 pt-3">
        <button onClick={onOrqaga} className="h-11 px-3 rounded-lg bg-white border flex items-center gap-1 font-semibold">
          <ArrowLeft className="w-5 h-5" /> Orqaga
        </button>
        <h2 className="text-xl font-extrabold ml-1">Ariza #{a.id}</h2>
      </div>

      {/* Holat */}
      <div className={`mx-3 mt-3 rounded-xl p-4 ${HOLAT_RANG[a.holat]}`}>
        <div className="text-lg font-extrabold">{HOLAT_MIJOZ[a.holat]}</div>
        <p className="text-[15px] mt-1">{TUSHUNTIRISH[a.holat]}</p>
      </div>

      {a.admin_izohi && a.ozgarishlar_korinadi && (
        <div className="mx-3 mt-3 rounded-xl bg-blue-600 text-white p-4">
          <div className="text-[13px] font-bold opacity-80 flex items-center gap-1"><MessageSquare className="w-4 h-4" /> KUDO menejeridan xabar</div>
          <p className="text-base mt-1 whitespace-pre-line">{a.admin_izohi}</p>
        </div>
      )}

      {ozgarishlar && (
        <div className="mx-3 mt-3 rounded-xl bg-white border p-3 text-[13px] space-y-1">
          <div className="font-bold text-[14px]">Biz nimalarni o'zgartirdik:</div>
          <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-amber-400" /> Sariq — soni yoki narxi o'zgardi (eskisi chizilgan)</div>
          <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-green-500 shrink-0" /> Yashil — biz qo'shimcha taklif qilyapmiz (kerak bo'lmasa olib tashlashingiz mumkin)</div>
          <div className="flex items-center gap-2"><span className="w-4 h-4 rounded bg-red-500" /> Qizil — bu mahsulot olib tashlandi</div>
        </div>
      )}

      <div className="mx-3 mt-3 bg-white rounded-xl border overflow-hidden">
        {a.qatorlar.map((q) => (
          <Qator key={q.id} q={q} onRasm={() => setRasm(q)}
            onOlibTashla={a.holat === "mijozda" && q.ozgarish === "yangi" ? () => taklifniOlibTashla(q) : undefined} />
        ))}
      </div>

      {/* Hisob */}
      <div className="mx-3 mt-3 bg-white rounded-xl border p-4 space-y-1 text-[15px]">
        <div className="flex justify-between"><span className="text-gray-600">Jami:</span><span>{som(a.summa)}</span></div>
        {a.chegirma_foiz > 0 && (
          <div className="flex justify-between text-green-700"><span>Chegirma {a.chegirma_foiz}%:</span><span>− {som(a.chegirma_summa)}</span></div>
        )}
        {jamiOzgardi ? (
          <div className="flex justify-between text-gray-500"><span>Siz so'ragan edingiz:</span><span className="line-through">{som(a.asl_jami)}</span></div>
        ) : null}
        <div className="flex justify-between text-xl font-extrabold pt-1 border-t"><span>To'lanadi:</span><span>{som(a.jami)}</span></div>
      </div>

      {xato && <p className="mx-3 mt-3 text-red-600 text-center font-medium">{xato}</p>}

      {/* Mijoz javobi */}
      {a.holat === "mijozda" && !qaytarRejim && (
        <div className="mx-3 mt-4 space-y-3">
          <button onClick={() => amal("tasdiqlash")} disabled={!!band}
            className="w-full h-16 rounded-xl bg-green-600 text-white text-xl font-extrabold flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[.98]">
            {band === "tasdiqlash" ? <Loader2 className="w-6 h-6 animate-spin" /> : <CheckCircle2 className="w-7 h-7" />} Roziman, tasdiqlayman
          </button>
          <button onClick={() => setQaytarRejim(true)}
            className="w-full h-14 rounded-xl bg-white border-2 border-gray-300 text-lg font-bold flex items-center justify-center gap-2">
            <PencilLine className="w-6 h-6" /> Rozi emasman, o'zgartirish so'rayman
          </button>
        </div>
      )}
      {a.holat === "mijozda" && qaytarRejim && (
        <div className="mx-3 mt-4 bg-white border-2 border-gray-300 rounded-xl p-3 space-y-2">
          <label className="font-bold text-base">Nimani o'zgartirish kerak?</label>
          <textarea value={izoh} onChange={(e) => setIzoh(e.target.value)} rows={3} autoFocus
            placeholder="Masalan: Amortizator 15 pachka bo'lsin"
            className="w-full p-3 rounded-lg border-2 border-gray-200 text-base outline-none focus:border-primary" />
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setQaytarRejim(false)} className="h-12 rounded-lg border-2 border-gray-300 font-bold">Orqaga</button>
            <button onClick={() => amal("qaytarish")} disabled={!izoh.trim() || !!band}
              className="h-12 rounded-lg bg-primary text-white font-bold flex items-center justify-center gap-2 disabled:opacity-50">
              {band === "qaytarish" && <Loader2 className="w-5 h-5 animate-spin" />} Yuborish
            </button>
          </div>
        </div>
      )}

      {/* To'lov */}
      {a.holat === "tasdiqlandi" && a.tolov && (
        <div className="mx-3 mt-4 space-y-3">
          <div className="text-center text-base font-bold">To'lov usulini tanlang:</div>
          {a.tolov.payme && (
            <button onClick={() => havolaOch(a.tolov!.payme!)}
              className="w-full h-16 rounded-xl bg-[#00CCCC] text-white text-xl font-extrabold active:scale-[.98]">
              Payme orqali to'lash
            </button>
          )}
          {a.tolov.uzum && (
            <button onClick={() => havolaOch(a.tolov!.uzum!)}
              className="w-full h-16 rounded-xl bg-[#7000FF] text-white text-xl font-extrabold active:scale-[.98]">
              Uzum orqali to'lash
            </button>
          )}
          {!a.tolov.uzum && a.tolov.uzum_ilova && (
            <div className="rounded-xl bg-violet-50 border border-violet-200 p-3 text-[15px]">
              <b>Uzum Bank ilovasi orqali:</b> to'lovlar bo'limida «KUDO» xizmatini toping va ariza raqamini kiriting: <b className="text-lg">{a.id}</b>, summa: <b>{som(a.jami)}</b>
            </div>
          )}
          {!a.tolov.payme && !a.tolov.uzum && !a.tolov.uzum_ilova && (
            <div className="rounded-xl bg-gray-100 p-4 text-center text-[15px]">
              Onlayn to'lov tez orada ishga tushadi. Hozircha to'lov bo'yicha menejer siz bilan bog'lanadi.
            </div>
          )}
        </div>
      )}

      {["yangi", "korilmoqda", "mijozda", "qaytarildi", "tasdiqlandi"].includes(a.holat) && (
        <button onClick={async () => { if (await sora("Arizani haqiqatan bekor qilasizmi?", "Ha, bekor qilish")) amal("bekor"); }} disabled={!!band}
          className="mx-auto mt-6 flex items-center gap-1 text-red-600 font-semibold text-[15px] h-11 px-4">
          <XCircle className="w-5 h-5" /> Arizani bekor qilish
        </button>
      )}

      {/* Tarix */}
      {a.tarix.length > 0 && (
        <details className="mx-3 mt-4 bg-white rounded-xl border p-3">
          <summary className="font-bold cursor-pointer">Tarix</summary>
          <div className="mt-2 space-y-1.5 text-[14px]">
            {a.tarix.map((t, i) => (
              <div key={i}>
                <span className="text-gray-500">{sana(t.vaqt)}</span>{" "}
                <b>{t.kim === "mijoz" ? "Siz" : t.kim === "admin" ? "KUDO" : "Tizim"}:</b> {t.matn}
              </div>
            ))}
          </div>
        </details>
      )}

      {rasm?.rasm && <Lightbox src={rasm.rasm} nomi={rasm.nomi} onClose={() => setRasm(null)} />}
    </div>
  );
};
