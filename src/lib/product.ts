import type { ApiProduct, ApiVariant } from "@/types";
import type { CartItem } from "@/context/CartContext";

export const baseImage = (p: ApiProduct): string | null =>
  p.asosiy_rasm ?? p.rasmlar.find((r) => r.asosiy)?.rasm ?? p.rasmlar[0]?.rasm ?? null;

/** Asosiy rasm birinchi turadigan rasmlar ro'yxati */
const baseImages = (p: ApiProduct): string[] => {
  const sorted = [...p.rasmlar].sort((a, b) => Number(b.asosiy) - Number(a.asosiy));
  return sorted.map((r) => r.rasm);
};

export const findVariant = (p: ApiProduct, car: string | null | undefined): ApiVariant | undefined =>
  car ? p.variantlar?.find((v) => v.avtomobil === car) : undefined;

/** Savat qatori kaliti: bitta mahsulotning har bir mashina turi alohida qator */
export const lineKey = (id: number, car?: string | null) => `${id}:${car ?? ""}`;

/** Tanlangan mashina turiga ko'ra ko'rinadigan nom, tavsif, narx va rasmlar. */
export const displayFor = (p: ApiProduct, car: string | null | undefined) => {
  const v = findVariant(p, car);
  const variantImages = (v?.rasmlar ?? []).map((r) => r.rasm);
  const rasmlar = variantImages.length > 0 ? variantImages : baseImages(p);
  return {
    nomi: v?.nomi || p.nomi,
    tavsifi: v?.tavsifi || p.tavsifi,
    narx: v?.narx ?? p.narx ?? null,
    rasmlar,
    rasm: rasmlar[0] ?? null,
  };
};

export const toCartItem = (p: ApiProduct, car?: string | null): Omit<CartItem, "soni"> => {
  const d = displayFor(p, car);
  return {
    key: lineKey(p.id, car),
    id: p.id,
    nomi: d.nomi,
    narx: d.narx,
    asosiy_rasm: d.rasm,
    mashina_turi: car ?? undefined,
    avtomobillar: p.avtomobillar,
  };
};

export const formatSom = (n: number | null | undefined) =>
  n == null ? "" : `${Math.round(n).toLocaleString("ru-RU").replace(/[\s,]/g, " ")} so'm`;
