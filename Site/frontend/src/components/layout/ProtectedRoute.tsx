import { type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { NotFoundPage } from "../../pages/NotFoundPage";

interface ProtectedRouteProps {
  children: ReactNode;
  /** Exige un utilisateur connecté */
  requireAuth?: boolean;
  /** Exige un compte administrateur (admin ou superadmin) */
  requireAdmin?: boolean;
  /** Interdit l'accès aux comptes Particulier seuls (pages B2B) */
  forbidParticulierOnly?: boolean;
  /** En cas de refus, renvoie une page 404 pour ne pas révéler l'existence de la route */
  stealthNotFound?: boolean;
}

export function ProtectedRoute({
  children,
  requireAuth = false,
  requireAdmin = false,
  forbidParticulierOnly = false,
  stealthNotFound = false,
}: ProtectedRouteProps) {
  const { user, profile, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#fcfbf8]">
        <div className="text-sm text-[#5b6963]">Chargement…</div>
      </div>
    );
  }

  // Route admin secrète :
  // - Si connecté en tant que client non-admin -> 404 (invisible)
  // - Si non connecté -> laisse AdminPage afficher son écran de connexion admin dédié
  // - Si connecté en tant qu'admin -> accès au tableau de bord
  if (requireAdmin) {
    if (user && !isAdmin) {
      return stealthNotFound ? <NotFoundPage /> : <Navigate to="/" replace />;
    }
    return <>{children}</>;
  }

  // Route nécessitant une connexion
  if (requireAuth && !user) {
    const redirectTarget = encodeURIComponent(
      `${location.pathname}${location.search}`
    );
    return (
      <Navigate
        to={`/connexion?mode=login&redirect=${redirectTarget}`}
        replace
      />
    );
  }

  // Route B2B réservée aux visiteurs non connectés, entreprises ou admins
  if (
    forbidParticulierOnly &&
    user &&
    profile?.role === "particulier"
  ) {
    return <Navigate to="/particuliers" replace />;
  }

  return <>{children}</>;
}
