import { useCallback, useEffect, useState } from "react";
import { ArizalarRoyxati, ArizaKorinish } from "./Arizalar";
import { Katalog } from "./Katalog";
import { Kirish } from "./Kirish";
import { ApiXato, Ariza, ArizaQisqa, Katalog as KatalogT, api, telegramYukla, tg, tokenOchir, tokenOl } from "./api";
import { Navbar, SorovProvider, Spinner, useSorov } from "./ui";

type Ekran = { nom: "katalog" } | { nom: "arizalar" } | { nom: "ariza"; id: number };

/** /optom — ulgurji mijozlar uchun Telegram webview ilovasi. */
const OptomIchki = () => {
  const sora = useSorov();
  const [tayyor, setTayyor] = useState(false);
  const [kirgan, setKirgan] = useState(!!tokenOl());
  const [katalog, setKatalog] = useState<KatalogT | null>(null);
  const [arizalar, setArizalar] = useState<ArizaQisqa[] | null>(null);
  const [ekran, setEkranAsl] = useState<Ekran>(() => {
    const id = Number(new URLSearchParams(window.location.search).get("ariza"));
    return id ? { nom: "ariza", id } : { nom: "katalog" };
  });
  const [xato, setXato] = useState("");
  const [chiqishSababi, setChiqishSababi] = useState("");

  const setEkran = (e: Ekran) => {
    setEkranAsl(e);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    document.title = "KUDO — Optom do'kon";
    telegramYukla().then(() => {
      tg()?.ready();
      tg()?.expand();
      setTayyor(true);
    });
  }, []);

  const chiqish = useCallback(() => {
    tokenOchir();
    setKirgan(false);
    setKatalog(null);
    setArizalar(null);
  }, []);

  const xatoUshla = useCallback((e: unknown) => {
    if (e instanceof ApiXato && (e.status === 401 || e.status === 403)) {
      setChiqishSababi(e.message);
      chiqish();
    }
    else setXato((e as Error).message);
  }, [chiqish]);

  const arizalarniYukla = useCallback(() => api.arizalar().then(setArizalar).catch(xatoUshla), [xatoUshla]);

  useEffect(() => {
    if (!kirgan || !tayyor) return;
    setXato("");
    api.katalog().then(setKatalog).catch(xatoUshla);
    arizalarniYukla();
    // Telegram bog'lanishi (xabarlar uchun) — har ochilganda yangilanadi
    if (tg()?.initData) api.kirish(tokenOl(), tg()!.initData).catch(() => undefined);
  }, [kirgan, tayyor, xatoUshla, arizalarniYukla]);

  useEffect(() => {
    if (!kirgan) return;
    const tekshir = () => document.visibilityState === "visible" && arizalarniYukla();
    const t = setInterval(tekshir, 60_000);
    document.addEventListener("visibilitychange", tekshir);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tekshir); };
  }, [kirgan, arizalarniYukla]);

  if (!tayyor) return <Spinner />;
  if (!kirgan) return <Kirish xabar={chiqishSababi} onKirdi={() => { setChiqishSababi(""); setKirgan(true); }} />;

  const kutilmoqda = (arizalar || []).filter((a) => a.holat === "mijozda" || a.holat === "tasdiqlandi").length;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 [-webkit-tap-highlight-color:transparent] [touch-action:manipulation]">
      <Navbar
        kutilmoqda={kutilmoqda}
        faol={ekran.nom === "katalog" ? "katalog" : "arizalar"}
        onArizalar={() => (ekran.nom === "katalog" ? (arizalarniYukla(), setEkran({ nom: "arizalar" })) : setEkran({ nom: "katalog" }))}
        onChiqish={async () => { if (await sora("Chiqasizmi? Qayta kirish uchun kod kerak bo'ladi.", "Ha, chiqish")) chiqish(); }}
      />
      {xato && (
        <div className="m-3 p-3 rounded-lg bg-red-50 text-red-700 text-center">
          {xato}
          <button onClick={() => window.location.reload()} className="block mx-auto mt-2 underline font-semibold">Qayta yuklash</button>
        </div>
      )}
      <div key={ekran.nom === "ariza" ? `a${ekran.id}` : ekran.nom} className="animate-in fade-in duration-200">
      {ekran.nom === "katalog" && (katalog
        ? <Katalog katalog={katalog} onYuborildi={(a: Ariza) => { arizalarniYukla(); setEkran({ nom: "ariza", id: a.id }); }} />
        : !xato && <Spinner />)}
      {ekran.nom === "arizalar" && (
        <ArizalarRoyxati arizalar={arizalar} onOch={(id) => setEkran({ nom: "ariza", id })} onKatalog={() => setEkran({ nom: "katalog" })} />
      )}
      {ekran.nom === "ariza" && (
        <ArizaKorinish key={ekran.id} id={ekran.id} onOrqaga={() => setEkran({ nom: "arizalar" })} onYangilandi={arizalarniYukla} />
      )}
      </div>
    </div>
  );
};

const OptomApp = () => (
  <SorovProvider>
    <OptomIchki />
  </SorovProvider>
);

export default OptomApp;
