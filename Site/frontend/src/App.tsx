import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { Header } from "./components/layout/Header";
import { Footer } from "./components/layout/Footer";
import { ProtectedRoute } from "./components/layout/ProtectedRoute";
import { ADMIN_ROUTE_PATH } from "./lib/adminRoute";
import { HomePage } from "./pages/HomePage";
import { ParticuliersPage } from "./pages/ParticuliersPage";
import { EntreprisesPage } from "./pages/EntreprisesPage";
import { BoutiquePage } from "./pages/BoutiquePage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { DemandeDevisPage } from "./pages/DemandeDevisPage";
import { MethodePage } from "./pages/MethodePage";
import { AProposPage } from "./pages/AProposPage";
import { ReservationPage } from "./pages/ReservationPage";
import { AuthPage } from "./pages/AuthPage";
import { MonEspacePage } from "./pages/MonEspacePage";
import { MentionsLegalesPage } from "./pages/MentionsLegalesPage";
import { PaiementPage } from "./pages/PaiementPage";
import { NotFoundPage } from "./pages/NotFoundPage";

const LazyAdminPage = lazy(() =>
  import("./pages/AdminPage").then((m) => ({ default: m.AdminPage }))
);

function AdminRouteElement() {
  return (
    <ProtectedRoute requireAdmin stealthNotFound>
      <Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center bg-[#fcfbf8] text-sm text-[#5b6963]">
            Chargement…
          </div>
        }
      >
        <LazyAdminPage />
      </Suspense>
    </ProtectedRoute>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace("#", ""));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname, hash]);

  return null;
}

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <ScrollToTop />
          <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/particuliers" element={<ParticuliersPage />} />
                <Route path="/entreprises" element={<ProtectedRoute forbidParticulierOnly><EntreprisesPage /></ProtectedRoute>} />
                <Route path="/demande-devis" element={<ProtectedRoute forbidParticulierOnly><DemandeDevisPage /></ProtectedRoute>} />
                <Route path="/boutique" element={<BoutiquePage />} />
                <Route path="/boutique/:productId" element={<ProductDetailPage />} />
                <Route path="/methode" element={<MethodePage />} />
                <Route path="/a-propos" element={<AProposPage />} />
                <Route path="/reservation" element={<ProtectedRoute requireAuth><ReservationPage /></ProtectedRoute>} />
                <Route path="/connexion" element={<AuthPage />} />
                <Route path="/mon-espace" element={<ProtectedRoute requireAuth><MonEspacePage /></ProtectedRoute>} />
                <Route path="/mentions-legales" element={<MentionsLegalesPage />} />
                <Route path="/paiement" element={<PaiementPage />} />
                <Route path={ADMIN_ROUTE_PATH} element={<AdminRouteElement />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
