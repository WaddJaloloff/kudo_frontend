export interface ApiVariant {
  id: number;
  avtomobil: string;
  avtomobil_slug: string;
  nomi: string;
  tavsifi: string;
  narx: number | null;
  rasm: string | null;
  rasmlar?: { id: number; rasm: string }[];
}

export interface ApiProduct {
  id: number;
  nomi: string;
  tavsifi: string;
  narx?: number | null;
  variantlar?: ApiVariant[];

  rasmlar: {
    id: number;
    rasm: string;
    asosiy: boolean;
  }[];

  xususiyatlar: {
    id: number;
    sarlavha: string;
  }[];

  mahsulot_kategoriyasi: string;
  avtomobillar: string[];

  kategoriyalar?: string[];
  asosiy_rasm?: string;
}
