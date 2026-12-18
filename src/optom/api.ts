// Optom (ulgurji) do'kon API — backend: kudo_backend/optom (docs/OPTOM.md)

export type Birlik = "pachka" | "dona";

export interface Mahsulot {
  id: number;
  nomi: string;
  rasm: string | null;
  narx_dona: number;
  pachka_soni: number;
  pachka_narx: number;
  /** Billz'da qoldiq bor (yoki bog'lanmagan) */
  omborda?: boolean;
  /** Omborda yo'q bo'lsa: kutilayotgan kelish sanasi (YYYY-MM-DD) */
  keladi_sana?: string | null;
}

const OYLAR = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

/** "2026-12-25" -> "25-dekabr" */
export const sanaMatn = (iso: string) => {
  const [, oy, kun] = iso.split("-").map(Number);
  return `${kun}-${OYLAR[oy - 1] || ""}`;
};

export interface Chegirma {
  min_summa: number;
  foiz: number;
}

export interface Katalog {
  mijoz: { ism: string };
  chegirmalar: Chegirma[];
  mahsulotlar: Mahsulot[];
}

export type Ozgarish = "" | "yangi" | "ozgardi" | "olib_tashlandi";

export interface ArizaQatori {
  id: number;
  mahsulot_id: number;
  nomi: string;
  rasm: string | null;
  birlik: Birlik;
  soni: number;
  pachka_soni: number;
  narx_dona: number;
  summa: number;
  izoh: string;
  ozgarish: Ozgarish;
  asl_birlik: Birlik | "";
  asl_soni: number | null;
  asl_narx_dona: number | null;
}

export type Holat =
  | "yangi" | "korilmoqda" | "mijozda" | "qaytarildi"
  | "tasdiqlandi" | "tolandi" | "yakunlandi" | "bekor";

export interface ArizaQisqa {
  id: number;
  holat: Holat;
  holat_nomi: string;
  summa: number;
  chegirma_foiz: number;
  chegirma_summa: number;
  jami: number;
  asl_jami: number;
  yaratilgan: string;
  yangilangan: string;
  tolov_usuli: string;
}

export interface Ariza extends ArizaQisqa {
  admin_izohi: string;
  mijoz_izohi: string;
  ozgarishlar_korinadi: boolean;
  qatorlar: ArizaQatori[];
  tarix: { kim: "mijoz" | "admin" | "tizim"; matn: string; vaqt: string }[];
  tolov: { payme: string | null; uzum: string | null; uzum_ilova: boolean; summa: number } | null;
}

const TOKEN_KEY = "kudo_optom_token";
export const tokenOl = () => localStorage.getItem(TOKEN_KEY) || "";
export const tokenSaqla = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const tokenOchir = () => localStorage.removeItem(TOKEN_KEY);

export class ApiXato extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function sorov<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/optom/${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(tokenOl() ? { "X-Optom-Token": tokenOl() } : {}),
      // Bir kod — bitta Telegram akkaunt: server har so'rovda tekshiradi
      ...(tg()?.initData ? { "X-Optom-Tg": tg()!.initData } : {}),
      ...(init.headers || {}),
    },
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* bo'sh javob */
  }
  if (!res.ok) {
    const detail = (body as { detail?: string } | null)?.detail;
    throw new ApiXato(res.status, detail || "Internet bilan muammo. Qayta urinib ko'ring.");
  }
  return body as T;
}

export const api = {
  kirish: (token: string, init_data: string) =>
    sorov<{ mijoz: { ism: string } }>("kirish/", { method: "POST", body: JSON.stringify({ token, init_data }) }),
  katalog: () => sorov<Katalog>("katalog/"),
  arizalar: () => sorov<ArizaQisqa[]>("arizalar/"),
  ariza: (id: number) => sorov<Ariza>(`arizalar/${id}/`),
  yuborish: (qatorlar: { mahsulot_id: number; birlik: Birlik; soni: number }[], izoh: string) =>
    sorov<Ariza>("arizalar/", { method: "POST", body: JSON.stringify({ qatorlar, izoh }) }),
  olibTashla: (id: number, qatorId: number) =>
    sorov<Ariza>(`arizalar/${id}/taklif/${qatorId}/olib-tashlash/`, { method: "POST" }),
  amal: (id: number, amal: "tasdiqlash" | "qaytarish" | "bekor", izoh = "") =>
    sorov<Ariza>(`arizalar/${id}/${amal}/`, { method: "POST", body: JSON.stringify({ izoh }) }),
};

export const som = (n: number | null | undefined) =>
  `${Math.round(n || 0).toLocaleString("ru-RU").replace(/[\s,\u00a0\u202f]/g, " ")} so'm`;

/** Summaga mos chegirma foizi (backend bilan bir xil qoida). */
export const chegirmaFoizi = (summa: number, pogonalar: Chegirma[]) =>
  pogonalar.filter((p) => summa >= p.min_summa).reduce((m, p) => Math.max(m, p.foiz), 0);

export const HOLAT_RANG: Record<Holat, string> = {
  yangi: "bg-blue-100 text-blue-800",
  korilmoqda: "bg-blue-100 text-blue-800",
  mijozda: "bg-amber-100 text-amber-900",
  qaytarildi: "bg-blue-100 text-blue-800",
  tasdiqlandi: "bg-violet-100 text-violet-800",
  tolandi: "bg-green-100 text-green-800",
  yakunlandi: "bg-gray-100 text-gray-700",
  bekor: "bg-red-100 text-red-700",
};

/** Mijozga tushunarli holat nomi. */
export const HOLAT_MIJOZ: Record<Holat, string> = {
  yangi: "Yuborildi — ko'rib chiqilmoqda",
  korilmoqda: "Ko'rib chiqilmoqda",
  mijozda: "Javobingiz kerak!",
  qaytarildi: "Izohingiz yuborildi — ko'rib chiqilmoqda",
  tasdiqlandi: "To'lov kutilmoqda",
  tolandi: "To'landi — tayyorlanmoqda",
  yakunlandi: "Topshirildi",
  bekor: "Bekor qilindi",
};

// ── Telegram WebApp ────────────────────────────────────────────────
interface TgWebApp {
  initData: string;
  ready: () => void;
  expand: () => void;
  openLink: (url: string) => void;
  HapticFeedback?: { impactOccurred: (s: string) => void; notificationOccurred: (s: string) => void };
}
export const tg = (): TgWebApp | undefined =>
  (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;

export function telegramYukla(): Promise<void> {
  if (tg()) return Promise.resolve();
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://telegram.org/js/telegram-web-app.js";
    s.onload = s.onerror = () => resolve();
    document.head.appendChild(s);
    setTimeout(resolve, 2500);
  });
}

export const havolaOch = (url: string) => {
  const w = tg();
  if (w?.initData) w.openLink(url);
  else window.open(url, "_blank");
};
