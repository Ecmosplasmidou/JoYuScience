import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ChevronDown, Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { ADMIN_ROUTE_PATH } from "../../lib/adminRoute";
import { CartDrawer } from "./CartDrawer";

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const { user, profile, isAdmin, isEntreprise, logout } = useAuth();
  const { totalCount } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate("/");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3.5 py-2 rounded-full text-[15px] font-medium transition-colors whitespace-nowrap ${
      isActive
        ? "bg-[#124837] text-white"
        : "text-[#24302c] hover:text-[#124837] hover:bg-[#f5f1e8]"
    }`;

  const entrepriseLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3.5 py-2 rounded-full text-[15px] font-medium transition-colors whitespace-nowrap ${
      isActive
        ? "bg-[#463256] text-white"
        : "text-[#24302c] hover:text-[#463256] hover:bg-[#f6f2f9]"
    }`;

  const isOnlyEntreprise = isEntreprise && !isAdmin;
  const isParticulierOnly = Boolean(user) && profile?.role === "particulier";

  const displayName = isAdmin
    ? "Administration"
    : isOnlyEntreprise && profile?.companyName
    ? profile.companyName
    : profile?.fullName
    ? profile.fullName.split(" ")[0]
    : "Mon compte";

  return (
    <header className="sticky top-0 z-50 w-full bg-[#fcfbf8]/95 backdrop-blur-md border-b border-[#e4ded0]">
      <div className="max-w-[1240px] mx-auto px-4 md:px-8 h-[78px] md:h-[86px] flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center shrink-0"
          title="JoYu Science — Accueil"
        >
          <img
            src="/assets/Logo-svg/Logo_desktop.svg"
            alt="JoYu Science — Neuroscience • Leadership • Corps • Esprit"
            className="hidden lg:block h-11 w-auto max-w-[200px] object-contain mix-blend-multiply"
          />
          <img
            src="/assets/Logo-svg/Logo_tablette-mobile.svg"
            alt="JoYu Science"
            className="block lg:hidden h-10 w-auto max-w-[155px] object-contain mix-blend-multiply"
          />
        </Link>

        {/* Navigation Desktop */}
        <nav
          className="hidden md:flex items-center justify-center flex-1"
          aria-label="Navigation principale"
        >
          <ul className="flex items-center gap-1">
            <li>
              <NavLink to="/" end className={navLinkClass}>
                Accueil
              </NavLink>
            </li>
            <li>
              <NavLink to="/particuliers" className={navLinkClass}>
                Particuliers
              </NavLink>
            </li>
            {!isParticulierOnly && (
              <li>
                <NavLink to="/entreprises" className={entrepriseLinkClass}>
                  Entreprises
                </NavLink>
              </li>
            )}
            <li>
              <NavLink to="/boutique" className={navLinkClass}>
                Boutique
              </NavLink>
            </li>
            <li>
              <NavLink to="/methode" className={navLinkClass}>
                La méthode
              </NavLink>
            </li>
            <li>
              <NavLink to="/a-propos" className={navLinkClass}>
                À propos
              </NavLink>
            </li>
          </ul>
        </nav>

        {/* Actions Desktop */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isAdmin
                    ? "border-[#124837] bg-[#124837] text-white hover:bg-[#0b3326]"
                    : isOnlyEntreprise
                    ? "border-[#463256]/40 bg-[#f7f4fa] text-[#463256] hover:bg-[#efe9f5]"
                    : "border-[#dcd5c5] bg-white text-[#124837] hover:border-[#bfa36f]"
                }`}
              >
                <span className="max-w-[140px] truncate">{displayName}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    userMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+10px)] min-w-[240px] bg-white border border-[#e4ded0] rounded-2xl shadow-[0_12px_36px_rgba(24,34,30,0.1)] p-2 z-50">
                  <div className="px-3.5 py-2.5 border-b border-[#e4ded0] mb-1">
                    <span className="block text-sm font-semibold text-[#18221e] truncate">
                      {profile?.fullName || displayName}
                    </span>
                    <span className="block text-xs text-[#5b6963] truncate">
                      {user.email}
                    </span>
                  </div>

                  {isAdmin && (
                    <Link
                      to={ADMIN_ROUTE_PATH}
                      onClick={() => setUserMenuOpen(false)}
                      className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#124837] bg-[#faf8f3] hover:bg-[#f0ece1] mb-1 transition-colors"
                    >
                      Tableau de bord &amp; Agenda
                    </Link>
                  )}

                  <Link
                    to="/mon-espace"
                    onClick={() => setUserMenuOpen(false)}
                    className={`block px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isOnlyEntreprise
                        ? "text-[#463256] hover:bg-[#f6f2f9]"
                        : "text-[#18221e] hover:bg-[#f5f1e8]"
                    }`}
                  >
                    {isOnlyEntreprise ? "Mon espace entreprise" : "Mon espace personnel"}
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#9b2c2c] hover:bg-red-50/70 transition-colors cursor-pointer text-left mt-0.5"
                  >
                    Se déconnecter
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/connexion?universe=particulier&mode=login"
                className="px-4 py-2.5 rounded-full border border-[#dcd5c5] bg-white hover:border-[#124837] text-sm font-semibold text-[#124837] whitespace-nowrap transition-colors"
              >
                Connexion
              </Link>

              <Link
                to="/demande-devis"
                className="px-4.5 py-2.5 rounded-full bg-[#463256] hover:bg-[#332340] text-sm font-semibold text-white whitespace-nowrap transition-colors"
              >
                Devis Entreprise
              </Link>
            </>
          )}

          {(user || totalCount > 0) && <CartDrawer />}
        </div>

        {/* Actions Mobile & Tablette */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          {(user || totalCount > 0) && <CartDrawer compact />}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              aria-label="Ouvrir le menu"
              className="h-10 px-3.5 rounded-full border border-[#dcd5c5] bg-white text-[#124837] inline-flex items-center gap-2 text-sm font-semibold"
            >
              <Menu className="w-4.5 h-4.5" />
              <span>Menu</span>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[310px] bg-[#fcfbf8] border-l border-[#e4ded0] overflow-y-auto px-6 py-6"
            >
              <SheetHeader className="pb-4 border-b border-[#e4ded0] text-left">
                <SheetTitle className="font-heading text-2xl text-[#124837]">
                  JoYu <span className="text-[#96763f]">Science</span>
                </SheetTitle>
              </SheetHeader>

              <ul className="flex flex-col gap-1 mt-5">
                <li>
                  <NavLink
                    to="/"
                    end
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-3 rounded-xl font-medium text-base text-[#18221e] hover:bg-[#f5f1e8]"
                  >
                    Accueil
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/particuliers"
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-3 rounded-xl font-semibold text-base text-[#124837] bg-[#f2f7f4] hover:bg-[#e6f1eb]"
                  >
                    Services Particuliers
                  </NavLink>
                </li>
                {!isParticulierOnly && (
                  <li>
                    <NavLink
                      to="/entreprises"
                      onClick={() => setMobileOpen(false)}
                      className="block px-4 py-3 rounded-xl font-semibold text-base text-[#463256] bg-[#f6f2fa] hover:bg-[#ece4f4]"
                    >
                      Services Entreprises
                    </NavLink>
                  </li>
                )}
                <li>
                  <NavLink
                    to="/boutique"
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-3 rounded-xl font-medium text-base text-[#18221e] hover:bg-[#f5f1e8]"
                  >
                    Boutique
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/methode"
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-3 rounded-xl font-medium text-base text-[#18221e] hover:bg-[#f5f1e8]"
                  >
                    La méthode
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/a-propos"
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-3 rounded-xl font-medium text-base text-[#18221e] hover:bg-[#f5f1e8]"
                  >
                    À propos
                  </NavLink>
                </li>
              </ul>

              <div className="mt-6 pt-5 border-t border-[#e4ded0] flex flex-col gap-2.5">
                {user ? (
                  <>
                    <div className="px-2 pb-1">
                      <span className="block text-sm font-semibold text-[#18221e] truncate">
                        {profile?.fullName || displayName}
                      </span>
                      <span className="block text-xs text-[#5b6963] truncate">
                        {user.email}
                      </span>
                    </div>

                    {isAdmin && (
                      <Link
                        to={ADMIN_ROUTE_PATH}
                        onClick={() => setMobileOpen(false)}
                        className="w-full text-center bg-[#124837] text-white font-semibold text-sm py-3.5 px-5 rounded-full"
                      >
                        Administration &amp; Agenda
                      </Link>
                    )}

                    <Link
                      to="/mon-espace"
                      onClick={() => setMobileOpen(false)}
                      className={`w-full text-center font-semibold text-sm py-3.5 px-5 rounded-full border ${
                        isAdmin
                          ? "bg-white text-[#124837] border-[#dcd5c5]"
                          : isOnlyEntreprise
                          ? "bg-[#463256] text-white border-[#463256]"
                          : "bg-[#124837] text-white border-[#124837]"
                      }`}
                    >
                      {isOnlyEntreprise ? "Mon espace entreprise" : "Mon espace personnel"}
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-center bg-white hover:bg-red-50 text-[#9b2c2c] font-medium text-sm py-3 px-4 rounded-full border border-[#e4ded0] cursor-pointer"
                    >
                      Se déconnecter
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/connexion?universe=particulier&mode=login"
                      onClick={() => setMobileOpen(false)}
                      className="w-full text-center bg-[#124837] text-white font-semibold text-sm py-3.5 px-4 rounded-full"
                    >
                      Connexion / Mon compte
                    </Link>
                    <Link
                      to="/demande-devis"
                      onClick={() => setMobileOpen(false)}
                      className="w-full text-center bg-[#463256] text-white font-semibold text-sm py-3.5 px-4 rounded-full"
                    >
                      Demander un devis Entreprise
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
