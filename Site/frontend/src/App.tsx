import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { Header } from "./components/layout/Header";
import { Footer } from "./components/layout/Footer";
import { HomePage } from "./pages/HomePage";
import { ParticuliersPage } from "./pages/ParticuliersPage";
import { EntreprisesPage } from "./pages/EntreprisesPage";
import { ConfirmationDevisPage } from "./pages/ConfirmationDevisPage";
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
import { AdminPage } from "./pages/AdminPage";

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
                <Route path="/entreprises" element={<EntreprisesPage />} />
                <Route path="/confirmation-devis" element={<ConfirmationDevisPage />} />
                <Route path="/demande-devis" element={<DemandeDevisPage />} />
                <Route path="/boutique" element={<BoutiquePage />} />
                <Route path="/boutique/:productId" element={<ProductDetailPage />} />
                <Route path="/methode" element={<MethodePage />} />
                <Route path="/a-propos" element={<AProposPage />} />
                <Route path="/reservation" element={<ReservationPage />} />
                <Route path="/connexion" element={<AuthPage />} />
                <Route path="/mon-espace" element={<MonEspacePage />} />
                <Route path="/mentions-legales" element={<MentionsLegalesPage />} />
                <Route path="/paiement" element={<PaiementPage />} />
                <Route path="/admin" element={<AdminPage />} />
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