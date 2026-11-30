import type { ApiProduct, ApiVariant } from "@/types";
import type { CartItem, CartVariant } from "@/context/CartContext";

export const baseImage = (p: ApiProduct): string | null =>
  p.asosiy_rasm ?? p.rasmlar.find((r) => r.asosiy)?.rasm ?? p.rasmlar[0]?.rasm ?? null;

export const findVariant = (p: ApiProduct, car: string | null | undefined): ApiVariant | undefined =>
  car ? p.variantlar?.find((v) => v.avtomobil === car) : undefined;

/** Tanlangan mashina turiga ko'ra ko'rinadigan nom, tavsif, narx va rasm. */
export const displayFor = (p: ApiProduct, car: string | null | undefined) => {
  const v = findVariant(p, car);
  return {
    nomi: v?.nomi || p.nomi,
    tavsifi: v?.tavsifi || p.tavsifi,
    narx: v?.narx ?? p.narx ?? null,
    rasm: v?.rasm ?? null,
  };
};

export const toCartItem = (p: ApiProduct, car?: string | null): Omit<CartItem, "soni"> => {
  const variants: CartVariant[] = (p.variantlar ?? []).map((v) => ({
    avtomobil: v.avtomobil,
    nomi: v.nomi,
    narx: v.narx,
    rasm: v.rasm,
  }));
  const base = { nomi: p.nomi, narx: p.narx ?? null, asosiy_rasm: baseImage(p) };
  return applyCar({ id: p.id, ...base, base, variantlar: variants, avtomobillar: p.avtomobillar }, car);
};

/** Savat qatoriga mashina turini qo'llash: nom, narx va rasm variantdan olinadi. */
export function applyCar<T extends Omit<CartItem, "soni">>(item: T, car?: string | null): T {
  const base = item.base ?? { nomi: item.nomi, narx: item.narx ?? null, asosiy_rasm: item.asosiy_rasm };
  const v = car ? item.variantlar?.find((x) => x.avtomobil === car) : undefined;
  return {
    ...item,
    base,
    mashina_turi: car ?? undefined,
    nomi: v?.nomi || base.nomi,
    narx: v?.narx ?? base.narx,
    asosiy_rasm: v?.rasm ?? base.asosiy_rasm,
  };
}

export const formatSom = (n: number | null | undefined) =>
  n == null ? "" : `${Math.round(n).toLocaleString("ru-RU").replace(/,/g, " ")} so'm`;
