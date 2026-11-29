import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Menu,
  User,
  Building2,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "../ui/sheet";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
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
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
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
    `px-3 py-2 rounded-full text-sm font-semibold transition-colors whitespace-nowrap ${
      isActive
        ? "bg-[#0f4a38] text-white"
        : "text-[#141f1b] hover:text-[#0f4a38] hover:bg-[#f7f4ec]"
    }`;

  const entrepriseLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-full text-sm font-semibold transition-colors whitespace-nowrap ${
      isActive
        ? "bg-[#452e57] text-white"
        : "text-[#141f1b] hover:text-[#452e57] hover:bg-[#f7f4ec]"
    }`;

  const isOnlyEntreprise = isEntreprise && !isAdmin;
  const isParticulierOnly = Boolean(user) && profile?.role === "particulier";

  const displayName = isAdmin
    ? "Admin"
    : isOnlyEntreprise && profile?.companyName
    ? profile.companyName
    : profile?.fullName
    ? profile.fullName.split(" ")[0]
    : "Mon espace";

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-[#dfd9ca]">
      <div className="max-w-[1240px] mx-auto px-4 md:px-7 h-[76px] md:h-[84px] flex items-center justify-between gap-3">
        <Link to="/" className="inline-flex items-center shrink-0" title="JoYu Science — Accueil">
          <img
            src="/assets/Logo-svg/Logo_desktop.svg"
            alt="JoYu Science — Neuroscience • Leadership • Corps • Esprit"
            className="hidden lg:block h-11 w-auto max-w-[190px] object-contain mix-blend-multiply"
          />
          <img
            src="/assets/Logo-svg/Logo_tablette-mobile.svg"
            alt="JoYu Science"
            className="block lg:hidden h-10 w-auto max-w-[155px] object-contain mix-blend-multiply"
          />
        </Link>

        {/* Navigation Desktop */}
        <nav className="hidden md:flex items-center justify-center flex-1" aria-label="Navigation principale">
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

        {/* Actions Desktop : Menu déroulant utilisateur connecté OU 2 boutons d'inscription */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full border text-xs lg:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isAdmin
                    ? "border-[#b89961] bg-[#0f4a38] text-white hover:bg-[#093124] shadow-xs"
                    : isOnlyEntreprise
                    ? "border-[#452e57] bg-[#fbf9fc] text-[#452e57] hover:bg-[#f3edf7]"
                    : "border-[#dfd9ca] bg-[#fbf9f4] text-[#0f4a38] hover:border-[#b89961] hover:bg-white"
                }`}
              >
                {isAdmin ? (
                  <ShieldCheck className="w-4 h-4 text-[#e5cf9e] shrink-0" />
                ) : isOnlyEntreprise ? (
                  <Building2 className="w-4 h-4 shrink-0" />
                ) : (
                  <User className="w-4 h-4 text-[#9e7d43] shrink-0" />
                )}
                <span className="max-w-[135px] truncate">{displayName}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    userMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-[calc(100%+10px)] min-w-[245px] bg-white border border-[#dfd9ca] border-t-2 border-t-[#b89961] rounded-2xl shadow-xl p-1.5 z-50">
                  <div className="px-3.5 py-2 border-b border-[#dfd9ca]/70 mb-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="block text-xs font-bold text-[#141f1b] truncate">
                        {profile?.fullName || displayName}
                      </span>
                      {isAdmin && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#e5cf9e]/50 text-[#0f4a38] border border-[#b89961]">
                          Admin
                        </span>
                      )}
                    </div>
                    <span className="block text-[11px] text-[#52605b] truncate">
                      {user.email}
                    </span>
                  </div>

                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-[#0f4a38] bg-[#fbf9f4] hover:bg-[#f2ece0] border border-[#b89961]/50 mb-1 transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#9e7d43] shrink-0" />
                      <span>Administration</span>
                    </Link>
                  )}

                  <Link
                    to="/mon-espace"
                    onClick={() => setUserMenuOpen(false)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                      isOnlyEntreprise
                        ? "text-[#452e57] hover:bg-[#f3edf7]"
                        : "text-[#0f4a38] hover:bg-[#f7f4ec]"
                    }`}
                  >
                    <LayoutDashboard className="w-4 h-4 shrink-0" />
                    <span>{isOnlyEntreprise ? "Mon espace entreprise" : "Mon espace"}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer text-left mt-0.5"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Se déconnecter</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/connexion?universe=particulier&mode=register"
                title="Inscription ou connexion Particulier"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#dfd9ca] bg-[#fbf9f4] hover:border-[#0f4a38] hover:bg-white text-xs font-bold text-[#0f4a38] whitespace-nowrap transition-all"
              >
                <User className="w-3.5 h-3.5 text-[#9e7d43] shrink-0" />
                <span>Particulier</span>
              </Link>

              <Link
                to="/connexion?universe=entreprise&mode=register"
                title="Inscription ou connexion Entreprise"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#b89961] bg-[#452e57] hover:bg-[#311f3f] text-xs font-bold text-white whitespace-nowrap shadow-xs transition-all"
              >
                <Building2 className="w-3.5 h-3.5 text-[#e5cf9e] shrink-0" />
                <span>Entreprise</span>
              </Link>
            </>
          )}

          {(user || totalCount > 0) && <CartDrawer />}
        </div>

        {/* Actions Mobile & Tablette */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir mon compte"
              className={`h-10 px-3 rounded-full border inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                isAdmin
                  ? "border-[#b89961] bg-[#0f4a38] text-white"
                  : isOnlyEntreprise
                  ? "border-[#452e57] bg-[#fbf9fc] text-[#452e57]"
                  : "border-[#dfd9ca] bg-[#fbf9f4] text-[#0f4a38]"
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-4 h-4 text-[#e5cf9e] shrink-0" />
              ) : isOnlyEntreprise ? (
                <Building2 className="w-4 h-4 text-[#452e57] shrink-0" />
              ) : (
                <User className="w-4 h-4 text-[#9e7d43] shrink-0" />
              )}
              <span className="max-w-[95px] truncate">{displayName}</span>
            </button>
          ) : (
            <Link
              to="/connexion?universe=entreprise&mode=register"
              aria-label="Inscription Entreprise"
              className="h-9 px-3 rounded-full bg-[#452e57] text-white inline-flex items-center gap-1 text-[11px] font-bold"
            >
              <Building2 className="w-3.5 h-3.5 text-[#e5cf9e]" />
              <span>Entreprise</span>
            </Link>
          )}

          {(user || totalCount > 0) && <CartDrawer compact />}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              aria-label="Ouvrir le menu"
              className="w-10 h-10 rounded-full border border-[#dfd9ca] bg-white text-[#0f4a38] inline-flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[300px] bg-white border-l border-[#dfd9ca] overflow-y-auto px-6 py-6"
            >
              <SheetHeader className="pb-4 border-b border-[#dfd9ca] text-left">
                <SheetTitle className="font-heading text-xl text-[#0f4a38]">
                  JoYu <span className="text-[#9e7d43]">Science</span>
                </SheetTitle>
              </SheetHeader>

              <ul className="flex flex-col gap-1.5 mt-5">
                <li>
                  <NavLink to="/" end onClick={() => setMobileOpen(false)} className="block px-3.5 py-2.5 rounded-xl font-semibold text-sm hover:bg-[#f7f4ec]">
                    Accueil
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/particuliers" onClick={() => setMobileOpen(false)} className="block px-3.5 py-2.5 rounded-xl font-semibold text-sm text-[#0f4a38] hover:bg-[#f7f4ec]">
                    Particuliers
                  </NavLink>
                </li>
                {!isParticulierOnly && (
                  <li>
                    <NavLink to="/entreprises" onClick={() => setMobileOpen(false)} className="block px-3.5 py-2.5 rounded-xl font-semibold text-sm text-[#452e57] hover:bg-[#f7f4ec]">
                      Entreprises
                    </NavLink>
                  </li>
                )}
                <li>
                  <NavLink to="/boutique" onClick={() => setMobileOpen(false)} className="block px-3.5 py-2.5 rounded-xl font-semibold text-sm hover:bg-[#f7f4ec]">
                    Boutique
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/methode" onClick={() => setMobileOpen(false)} className="block px-3.5 py-2.5 rounded-xl font-semibold text-sm hover:bg-[#f7f4ec]">
                    La méthode
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/a-propos" onClick={() => setMobileOpen(false)} className="block px-3.5 py-2.5 rounded-xl font-semibold text-sm hover:bg-[#f7f4ec]">
                    À propos
                  </NavLink>
                </li>
              </ul>

              <div className="mt-6 pt-5 border-t border-[#dfd9ca] flex flex-col gap-2.5">
                {user ? (
                  <>
                    <div className="px-2 pb-1">
                      <span className="block text-xs font-bold text-[#141f1b] truncate">
                        {profile?.fullName || displayName}
                      </span>
                      <span className="block text-[11px] text-[#52605b] truncate">
                        {user.email}
                      </span>
                    </div>

                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="w-full inline-flex items-center justify-center gap-2 bg-[#0f4a38] hover:bg-[#093124] text-white font-bold text-sm py-3 px-5 rounded-full border border-[#b89961]"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#e5cf9e]" />
                        Administration
                      </Link>
                    )}

                    <Link
                      to="/mon-espace"
                      onClick={() => setMobileOpen(false)}
                      className={`w-full inline-flex items-center justify-center gap-2 font-bold text-sm py-3 px-5 rounded-full border ${
                        isAdmin
                          ? "bg-[#fbf9f4] text-[#0f4a38] border-[#b89961]"
                          : isOnlyEntreprise
                          ? "bg-[#452e57] text-white border-[#b89961]"
                          : "bg-[#0f4a38] text-white border-[#b89961]"
                      }`}
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#9e7d43]" />
                      {isOnlyEntreprise ? "Mon espace entreprise" : "Mon espace"}
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-red-50 text-red-700 font-bold text-xs py-2.5 px-4 rounded-full border border-red-200 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Se déconnecter
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/connexion?universe=particulier&mode=register"
                      onClick={() => setMobileOpen(false)}
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#0f4a38] text-white font-bold text-xs py-3 px-4 rounded-full border border-[#b89961]"
                    >
                      <User className="w-4 h-4 text-[#e5cf9e]" />
                      Particulier
                    </Link>
                    <Link
                      to="/connexion?universe=entreprise&mode=register"
                      onClick={() => setMobileOpen(false)}
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#452e57] text-white font-bold text-xs py-3 px-4 rounded-full border border-[#b89961]"
                    >
                      <Building2 className="w-4 h-4 text-[#e5cf9e]" />
                      Entreprise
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