import { useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import kudoLogo from "@/assets/kudo.png";
import { api, havolaOch, tg, tokenSaqla } from "./api";

/** Xabardagi https:// havolani bosiladigan qiladi */
const Matn = ({ matn }: { matn: string }) => {
  const m = matn.match(/https?:\/\/\S+/);
  if (!m) return <>{matn}</>;
  const [oldin, keyin] = [matn.slice(0, m.index), matn.slice((m.index ?? 0) + m[0].length)];
  return (
    <>
      {oldin}
      <button type="button" onClick={() => havolaOch(m[0])} className="block mx-auto mt-2 underline text-primary font-bold">
        {m[0].replace(/^https?:\/\//, "")}
      </button>
      {keyin}
    </>
  );
};

/** Birinchi ekran: tokenni kiritish (bir marta). */
export const Kirish = ({ onKirdi, xabar = "" }: { onKirdi: (ism: string) => void; xabar?: string }) => {
  const [token, setToken] = useState("");
  const [xato, setXato] = useState(xabar);
  const [yuklanmoqda, setYuklanmoqda] = useState(false);

  const kir = async (t = token) => {
    const toza = t.replace(/\s+/g, "");
    if (!toza) {
      setXato("Kodni kiriting");
      return;
    }
    setYuklanmoqda(true);
    setXato("");
    try {
      const r = await api.kirish(toza, tg()?.initData || "");
      tokenSaqla(toza);
      tg()?.HapticFeedback?.notificationOccurred("success");
      onKirdi(r.mijoz.ism);
    } catch (e) {
      tg()?.HapticFeedback?.notificationOccurred("error");
      setXato((e as Error).message);
    } finally {
      setYuklanmoqda(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col animate-in fade-in duration-300 items-center justify-center px-5 py-10">
      <img src={kudoLogo} alt="KUDO" className="h-14 mb-4" />
      <h1 className="text-2xl font-extrabold text-center">Optom do'kon</h1>
      <p className="text-center text-gray-600 mt-2 mb-6 text-base">
        Sizga berilgan <b>kirish kodini</b> kiriting.<br />Buni faqat bir marta qilasiz.
      </p>
      <div className="w-full max-w-sm space-y-3">
        <div className="relative">
          <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-400" />
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && kir()}
            placeholder="Kodni shu yerga yozing"
            autoCapitalize="off" autoCorrect="off" spellCheck={false}
            className="w-full h-14 pl-12 pr-3 rounded-xl border-2 border-gray-300 focus:border-primary outline-none text-lg font-mono tracking-wide bg-white"
          />
        </div>
        <button onClick={() => kir()} disabled={yuklanmoqda}
          className="w-full h-14 rounded-xl bg-primary text-white font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[.98]">
          {yuklanmoqda && <Loader2 className="w-6 h-6 animate-spin" />} Kirish
        </button>
        {xato && <p className="text-red-600 text-center text-base font-medium"><Matn matn={xato} /></p>}
        <p className="text-center text-gray-500 text-sm pt-4">Kod yo'qmi? KUDO menejeriga murojaat qiling.</p>
      </div>
    </div>
  );
};
