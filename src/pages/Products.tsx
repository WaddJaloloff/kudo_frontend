import { useMemo, useState, useEffect } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Minus, ShoppingCart, Search, Phone } from "lucide-react";
import ScrollReveal from "@/components/ScrollReveal";
import ProductModal from "@/components/ProductModal";
import type { ApiProduct } from "@/types";
import { displayFor, formatSom, lineKey, toCartItem } from "@/lib/product";
import { CartDrawer } from "@/components/CartDrawer";
import { useCart } from "@/context/CartContext";
import { useLang, LangSwitcher } from "@/context/LangContext";
import Footer from "@/components/Footer";
import { useSEO } from "@/hooks/useSEO";

const Products = ({ openCart = false }: { openCart?: boolean }) => {
  const { t } = useLang();
  const navigate = useNavigate();
  const { pid: pidParam } = useParams();
  useSEO({
    title: "KUDO Katalog — Avtomobil zapchastlari | Автозапчасти онлайн каталог",
    description: "KUDO katalogi: Hyundai, Kia, Toyota, Chevrolet, Nexia va boshqa avtomobillar uchun original ehtiyot qismlari. Toshkent, O'zbekiston. ☎ +998 99 736-44-44",
    canonical: "https://kudo.uz/products",
  });
  const { items, addToCart, updateQty, qtyForProduct, totalCount, totalSum, allPriced, setCartOpen, lastAdded } = useCart();
  const [barPop, setBarPop] = useState(false);

  // /cart manzili ochilganda savat oynasi ochiladi
  useEffect(() => {
    if (openCart) setCartOpen(true);
  }, [openCart, setCartOpen]);

  // Savatga qo'shilganda pastki tugma "sakraydi"
  useEffect(() => {
    if (!lastAdded) return;
    setBarPop(false);
    const r = requestAnimationFrame(() => setBarPop(true));
    const tid = setTimeout(() => setBarPop(false), 600);
    return () => { cancelAnimationFrame(r); clearTimeout(tid); };
  }, [lastAdded]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<ApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();

  const categories = useMemo(() => {
    const cats = Array.from(new Set(products.flatMap((p) => p.kategoriyalar)));
    return cats;
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let result = activeCategory === "ALL"
      ? products
      : products.filter((p) => p.kategoriyalar.includes(activeCategory));
    if (q) {
      result = result.filter(
        (p) =>
          p.nomi.toLowerCase().includes(q) ||
          p.mahsulot_kategoriyasi.toLowerCase().includes(q) ||
          p.tavsifi?.toLowerCase().includes(q) ||
          p.kategoriyalar.some((k) => k.toLowerCase().includes(q)) ||
          p.avtomobillar.some((a) => a.toLowerCase().includes(q))
      );
    }
    return result;
  }, [activeCategory, products, search]);

  useEffect(() => {
    fetch("/api/products/")
      .then((res) => {
        if (!res.ok) throw new Error("Network response was not ok");
        return res.json();
      })
      .then((data) => { setProducts(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  // To'liq manzil: /products/12 (eski /products?pid=12 ham ishlaydi), bosh sahifadan: /products?nomi=...
  useEffect(() => {
    if (loading || products.length === 0) return;
    const pid = pidParam || searchParams.get("pid");
    const nomi = searchParams.get("nomi")?.trim().toLowerCase();
    let found: ApiProduct | undefined;
    if (pid) found = products.find((p) => String(p.id) === pid);
    else if (nomi) {
      found = products.find((p) => p.nomi.trim().toLowerCase() === nomi)
        || products.find((p) => p.nomi.toLowerCase().includes(nomi));
      if (!found) setSearch(searchParams.get("nomi") || "");
    }
    if (found) {
      setSelectedProduct(found);
      if (!pidParam) navigate(`/products/${found.id}`, { replace: true });
    } else if (pidParam) {
      navigate("/products", { replace: true });
    } else if (nomi) {
      setSearchParams({}, { replace: true });
    }
  }, [loading, products, pidParam, searchParams, navigate, setSearchParams]);

  const handleOpenProduct = (product: ApiProduct) => {
    setSelectedProduct(product);
    navigate(`/products/${product.id}`, { replace: true });
  };

  const handleCloseModal = (open: boolean) => {
    if (!open) {
      setSelectedProduct(null);
      navigate("/products", { replace: true });
    }
  };

  // Mashina turisiz mahsulotning savat qatori
  const getPlainLine = (id: number) => items.find((i) => i.key === lineKey(id, null));

  const handleAddToCart = (e: React.MouseEvent, product: ApiProduct) => {
    e.stopPropagation();
    if (product.avtomobillar.length > 0) {
      handleOpenProduct(product);
      return;
    }
    addToCart(toCartItem(product));
  };

  const handleUpdateQty = (e: React.MouseEvent, key: string, delta: number) => {
    e.stopPropagation();
    updateQty(key, delta);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-[3px] border-red-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 border-b border-primary/10 bg-primary shadow-md">
        <div className="container mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-foreground/70 hover:text-primary-foreground transition-colors shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{t.home}</span>
          </Link>
          <h1 className="text-base font-bold text-primary-foreground flex-1 min-w-0 whitespace-nowrap truncate">
            KUDO <span className="text-primary-foreground/80">{t.catalog}</span>
          </h1>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LangSwitcher />
            <a
              href="tel:+998997364444"
              aria-label={t.call}
              className="p-2 rounded-full bg-white/15 hover:bg-white/30 transition-colors"
            >
              <Phone className="h-5 w-5 text-white" />
            </a>
            <CartDrawer variant="catalog" />
          </div>
        </div>
      </header>

      <main className={`container mx-auto px-4 pt-10 flex-1 ${totalCount > 0 ? "pb-28 sm:pb-10" : "pb-10"}`}>
        <ScrollReveal>
          <div className="text-center mb-8">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary mb-2">
              {t.catalog}
            </p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-foreground">
              {t.catalog}
            </h2>
            <p className="mt-3 text-muted-foreground max-w-lg mx-auto text-sm">
              {t.productCount}
            </p>
          </div>
        </ScrollReveal>

        {/* Live Search */}
        <ScrollReveal>
          <div className="relative max-w-md mx-auto mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border-2 border-primary/30 bg-background pl-9 pr-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all shadow-sm"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <span className="text-base leading-none">x</span>
              </button>
            )}
          </div>
        </ScrollReveal>

        {/* Category Tabs - below search */}
        <ScrollReveal>
          {/* Mobile: 3-row grid with horizontal scroll */}
          <div className="md:hidden overflow-x-auto pb-2 mb-8">
            <div className="grid grid-rows-3 grid-flow-col auto-cols-max gap-2 w-max">
              <button
                onClick={() => setActiveCategory("ALL")}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  activeCategory === "ALL"
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                    : "bg-secondary text-foreground hover:bg-primary/10 hover:text-primary"
                }`}
              >
                {t.allCats}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    activeCategory === cat
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                      : "bg-secondary text-foreground hover:bg-primary/10 hover:text-primary"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop: flex-wrap centered */}
          <div className="hidden md:flex flex-wrap justify-center gap-2 mb-10">
            <button
              onClick={() => setActiveCategory("ALL")}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 cursor-pointer ${
                activeCategory === "ALL"
                  ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                  : "bg-secondary text-foreground hover:bg-primary/10 hover:text-primary"
              }`}
            >
              {t.allCats}
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  activeCategory === cat
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                    : "bg-secondary text-foreground hover:bg-primary/10 hover:text-primary"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </ScrollReveal>

        {filtered.length === 0 && (
          <div className="text-center py-32 text-muted-foreground">
            <Search className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">{t.noResults}</p>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
          {filtered.map((p, i) => {
            const mainImage = p.asosiy_rasm || p.rasmlar.find((img) => img.asosiy)?.rasm || p.rasmlar[0]?.rasm;
            const hasCars = p.avtomobillar.length > 0;
            const plainLine = hasCars ? undefined : getPlainLine(p.id);
            const totalQty = hasCars ? qtyForProduct(p.id) : 0;
            const narx = displayFor(p, null).narx;

            return (
              // Kechikish faqat qator ichida (ustunlar soni bo'yicha) — tez scrollda ham darhol ko'rinadi
              <ScrollReveal key={p.id} delay={(i % 3) * 50}>
                <div
                  onClick={() => handleOpenProduct(p)}
                  className="group relative rounded-2xl border border-border bg-card overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-primary/10 hover:border-primary/40 hover:-translate-y-1 cursor-pointer flex flex-col"
                >
                  <div className="overflow-hidden bg-secondary/30 aspect-square">
                    {mainImage ? (
                      <img
                        src={mainImage}
                        alt={p.nomi}
                        className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                        <ShoppingCart className="w-10 h-10" />
                      </div>
                    )}
                  </div>

                  <div className="p-3 flex-1 flex flex-col">
                    <div className="flex flex-wrap gap-1 mb-1.5">
                      {p.avtomobillar.slice(0, 2).map((avto) => (
                        <span
                          key={avto}
                          className="inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary"
                        >
                          {avto}
                        </span>
                      ))}
                      {p.avtomobillar.length > 2 && (
                        <span className="inline-block rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                          +{p.avtomobillar.length - 2}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-foreground line-clamp-2 group-hover:text-primary transition-colors flex-1">
                      {p.nomi}
                    </h3>
                    <div className="mt-1 text-[10px] font-semibold text-muted-foreground">
                      {p.mahsulot_kategoriyasi}
                    </div>
                    {narx != null && (
                      <div className="mt-1 text-sm font-extrabold text-foreground">{formatSom(narx)}</div>
                    )}
                  </div>

                  <div
                    className="px-3 pb-3 pt-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {hasCars ? (
                      <button
                        onClick={(e) => handleAddToCart(e, p)}
                        className="w-full flex items-center justify-center gap-1.5 bg-primary text-primary-foreground rounded-xl py-2 text-xs font-bold hover:bg-primary/90 active:scale-95 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {t.addToCart}
                        {totalQty > 0 && (
                          <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-white text-primary text-[10px] font-extrabold">
                            {totalQty}
                          </span>
                        )}
                      </button>
                    ) : plainLine ? (
                      <div className="flex items-center justify-between bg-primary/10 rounded-xl px-2 py-1.5 border border-primary/20">
                        <button
                          onClick={(e) => handleUpdateQty(e, plainLine.key, -1)}
                          className="w-7 h-7 rounded-lg bg-white border border-border flex items-center justify-center hover:bg-red-50 hover:border-red-300 transition-colors shadow-sm"
                        >
                          <Minus className="w-3.5 h-3.5 text-gray-600" />
                        </button>
                        <span className="text-sm font-bold text-primary min-w-[20px] text-center">
                          {plainLine.soni}
                        </span>
                        <button
                          onClick={(e) => handleUpdateQty(e, plainLine.key, 1)}
                          className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center hover:bg-primary/90 transition-colors shadow-sm"
                        >
                          <Plus className="w-3.5 h-3.5 text-white" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => handleAddToCart(e, p)}
                        className="w-full flex items-center justify-center gap-1.5 bg-primary text-primary-foreground rounded-xl py-2 text-xs font-bold hover:bg-primary/90 active:scale-95 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {t.addToCart}
                      </button>
                    )}
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </main>

      {/* Mobil: pastda savat tugmasi — savatdagi soni va jami summasi bilan */}
      {totalCount > 0 && !selectedProduct && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 px-4 pt-6 pb-4 bg-gradient-to-t from-background via-background/90 to-transparent pointer-events-none">
          <button
            onClick={() => setCartOpen(true)}
            className={`pointer-events-auto w-full flex items-center gap-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground shadow-lg shadow-primary/40 active:scale-[0.98] transition-transform ${barPop ? "cart-bar-pop" : ""}`}
          >
            <span className="relative">
              <ShoppingCart className="h-5 w-5" />
              <span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-primary text-[10px] font-extrabold flex items-center justify-center">
                {totalCount > 99 ? "99+" : totalCount}
              </span>
            </span>
            <span className="flex-1 text-left text-base font-bold">{t.cart}</span>
            {totalSum > 0 && (
              <span className="text-base font-extrabold tabular-nums">
                {formatSom(totalSum)}{!allPriced && " +"}
              </span>
            )}
          </button>
          <style>{`
            @keyframes cartBarPop { 0%{transform:scale(1)} 35%{transform:scale(1.06)} 70%{transform:scale(.98)} 100%{transform:scale(1)} }
            .cart-bar-pop { animation: cartBarPop .5s ease-out both; }
          `}</style>
        </div>
      )}

      <ProductModal
        product={selectedProduct}
        open={!!selectedProduct}
        onOpenChange={handleCloseModal}
      />
      <Footer />
    </div>
  );
};

export default Products;
