import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useEffect } from "react";
import Index from "./pages/Index";
import Products from "./pages/Products";
import NotFound from "./pages/NotFound";
import LangRedirect from "./pages/LangRedirect";
import OptomApp from "./optom/OptomApp";
import { CartProvider, useCart } from "./context/CartContext";
import { LangProvider, useLang } from "./context/LangContext";

const queryClient = new QueryClient();

declare global {
  interface Window {
    ym?: (id: number, action: string, url: string) => void;
  }
}

const MetricaTracker = () => {
  const location = useLocation();
  useEffect(() => {
    if (typeof window.ym === "function") {
      window.ym(113708440, "hit", window.location.href);
    }
  }, [location.pathname]);
  return null;
};

/** Bot orqali buyurtma tasdiqlangach: savat bo'shatilgan, bosh sahifaga qaytiladi */
const OrderDoneRedirect = () => {
  const { orderDone, ackOrderDone } = useCart();
  const { t } = useLang();
  const navigate = useNavigate();
  useEffect(() => {
    if (!orderDone) return;
    ackOrderDone();
    if (window.location.pathname.startsWith("/optom")) return;
    navigate("/", { replace: true });
    window.scrollTo({ top: 0 });
    toast.success(t.orderAccepted, { duration: 5000 });
  }, [orderDone, ackOrderDone, navigate, t]);
  return null;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner position="top-center" richColors closeButton={false} />
      <LangProvider>
        <CartProvider>
          <BrowserRouter>
            <MetricaTracker />
            <OrderDoneRedirect />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/products" element={<Products />} />
              <Route path="/products/:pid" element={<Products />} />
              <Route path="/cart" element={<Products openCart />} />
              <Route path="/order" element={<Navigate to="/products" replace />} />
              <Route path="/optom" element={<OptomApp />} />
              <Route path="/:lang/*" element={<LangRedirect />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </CartProvider>
      </LangProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
