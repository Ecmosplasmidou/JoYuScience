import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { useAuth, type AccountRole } from "../context/AuthContext";
import {
  formatSiretInput,
  isValidEmail,
  isValidPhone,
  isValidSiret,
  sanitizeInternalRedirect,
  sanitizePersonNameInput,
  sanitizePhoneInput,
} from "../lib/validation";

type AuthMode = "login" | "register" | "forgot" | "complete-phone";
type UserUniverse = "particulier" | "entreprise";

function mapFirebaseError(code?: string, fallback?: string): string {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Adresse e-mail ou mot de passe incorrect.";
    case "auth/email-already-in-use":
      return "Un compte existe déjà avec cette adresse e-mail.";
    case "auth/weak-password":
      return "Le mot de passe doit contenir au moins 6 caractères.";
    case "auth/invalid-email":
      return "Veuillez saisir une adresse e-mail valide.";
    case "auth/popup-closed-by-user":
      return "La fenêtre de connexion Google a été fermée avant la validation.";
    case "auth/too-many-requests":
      return "Trop de tentatives. Veuillez patienter quelques instants.";
    default:
      return fallback || "Une erreur est survenue. Veuillez réessayer.";
  }
}

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const explicitRedirect = searchParams.get("redirect");
  const initialMode = (searchParams.get("mode") as AuthMode) || "login";
  const initialUniverse =
    (searchParams.get("universe") as UserUniverse) || "particulier";

  const [universe, setUniverse] = useState<UserUniverse>(initialUniverse);
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Champs d'inscription Entreprise
  const [companyName, setCompanyName] = useState("");
  const [siret, setSiret] = useState("");
  const [hasNoSiretYet, setHasNoSiretYet] = useState(false);
  const [adminMessage, setAdminMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [pendingAdminSent, setPendingAdminSent] = useState(false);

  const {
    login,
    loginEntreprise,
    loginWithGoogle,
    updateUserPhone,
    register,
    registerEntreprise,
    resetPassword,
    profile,
  } = useAuth();
  const navigate = useNavigate();

  const resolveDestination = (role: AccountRole): string => {
    const fallback =
      role === "admin" || role === "superadmin"
        ? "/admin"
        : role === "entreprise"
        ? "/entreprises"
        : "/particuliers";
    if (explicitRedirect) {
      return sanitizeInternalRedirect(explicitRedirect, fallback);
    }
    return fallback;
  };

  useEffect(() => {
    const u = searchParams.get("universe") as UserUniverse | null;
    const m = searchParams.get("mode") as AuthMode | null;
    if (u === "entreprise" || u === "particulier") {
      setUniverse(u);
    }
    if (m === "login" || m === "register" || m === "forgot") {
      setMode(m);
    }
    setErrorMsg(null);
    setPendingAdminSent(false);
  }, [searchParams]);

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setErrorMsg(null);
    setResetSent(false);
    setPendingAdminSent(false);
    setShowPassword(false);
  };

  const switchUniverse = (newUniv: UserUniverse) => {
    setUniverse(newUniv);
    setErrorMsg(null);
    setPendingAdminSent(false);
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const { needsPhone } = await loginWithGoogle();
      if (needsPhone) {
        setFullName(profile?.fullName || "");
        setMode("complete-phone");
      } else {
        navigate(resolveDestination(profile?.role || "particulier"));
      }
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      setErrorMsg(mapFirebaseError(firebaseErr.code, firebaseErr.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validations Poka-Yoke avant appel Firebase
    if (mode !== "complete-phone" && !isValidEmail(email)) {
      setErrorMsg("Veuillez saisir une adresse e-mail valide (ex. nom@domaine.fr).");
      return;
    }

    if (mode === "register" || mode === "complete-phone") {
      if (fullName.trim().length < 2) {
        setErrorMsg("Veuillez indiquer votre prénom et votre nom (au moins 2 caractères).");
        return;
      }
      if (!isValidPhone(phone)) {
        setErrorMsg("Veuillez saisir un numéro de téléphone valide (entre 8 et 15 chiffres).");
        return;
      }
    }

    if (mode === "register") {
      if (password.length < 6) {
        setErrorMsg("Le mot de passe doit contenir au moins 6 caractères.");
        return;
      }
      if (universe === "entreprise") {
        if (companyName.trim().length < 2) {
          setErrorMsg("Veuillez renseigner le nom de votre entreprise.");
          return;
        }
        if (!hasNoSiretYet && !isValidSiret(siret)) {
          setErrorMsg("Le numéro SIRET doit contenir exactement 14 chiffres.");
          return;
        }
        if (hasNoSiretYet && adminMessage.trim().length < 10) {
          setErrorMsg(
            "Veuillez préciser votre activité et votre besoin (au moins 10 caractères)."
          );
          return;
        }
      }
    }

    setSubmitting(true);

    try {
      if (mode === "forgot") {
        await resetPassword(email);
        setResetSent(true);
        return;
      }

      if (mode === "complete-phone") {
        await updateUserPhone(phone, fullName);
        navigate(resolveDestination(profile?.role || "particulier"));
        return;
      }

      if (universe === "entreprise") {
        if (mode === "login") {
          const role = await loginEntreprise({ email, password });
          navigate(resolveDestination(role));
        } else if (mode === "register") {
          const { pendingApproval } = await registerEntreprise({
            fullName,
            email,
            phone,
            password,
            companyName,
            siret,
            hasNoSiretYet,
            adminMessage,
          });
          if (pendingApproval) {
            setPendingAdminSent(true);
          } else {
            navigate("/entreprises");
          }
        }
      } else {
        if (mode === "login") {
          const role = await login(email, password);
          navigate(resolveDestination(role));
        } else if (mode === "register") {
          await register({ fullName, email, phone, password });
          navigate("/particuliers");
        }
      }
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      setErrorMsg(mapFirebaseError(firebaseErr.code, firebaseErr.message));
    } finally {
      setSubmitting(false);
    }
  };

  const isPlum = universe === "entreprise";

  return (
    <div className="min-h-[calc(100svh-86px)] bg-[#faf8f3] py-14 md:py-20 px-5">
      <div className="max-w-[520px] mx-auto bg-white border border-[#e4ded0] rounded-[26px] p-7 sm:p-10 shadow-[0_8px_30px_rgba(24,34,30,0.05)]">
        {/* Sélecteur Particulier vs Entreprise */}
        {(mode === "login" || mode === "register") && (
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#f5f1e8] border border-[#e4ded0] mb-7">
            <button
              type="button"
              onClick={() => switchUniverse("particulier")}
              className={`py-2.5 px-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center transition-colors cursor-pointer ${
                universe === "particulier"
                  ? "bg-white text-[#124837] shadow-xs border border-[#dcd5c5]"
                  : "text-[#5b6963] hover:text-[#18221e]"
              }`}
            >
              Particulier
            </button>
            <button
              type="button"
              onClick={() => switchUniverse("entreprise")}
              className={`py-2.5 px-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center transition-colors cursor-pointer ${
                universe === "entreprise"
                  ? "bg-[#463256] text-white shadow-xs"
                  : "text-[#5b6963] hover:text-[#463256]"
              }`}
            >
              Entreprise
            </button>
          </div>
        )}

        <div className="text-center mb-7">
          <span
            className={`block text-xs font-semibold tracking-[0.18em] uppercase mb-2 ${
              isPlum ? "text-[#463256]" : "text-[#96763f]"
            }`}
          >
            {isPlum
              ? "Espace Professionnel & Entreprises"
              : "Espace Personnel JoYu Science"}
          </span>
          <h1
            className={`font-heading text-2xl sm:text-3xl font-medium ${
              isPlum ? "text-[#463256]" : "text-[#124837]"
            }`}
          >
            {mode === "login" && (isPlum ? "Connexion Entreprise" : "Connexion")}
            {mode === "register" &&
              (isPlum ? "Créer un compte Entreprise" : "Créer un compte")}
            {mode === "forgot" && "Mot de passe oublié"}
            {mode === "complete-phone" && "Finalisez votre profil"}
          </h1>
          <p className="text-[15px] text-[#5b6963] mt-2 leading-relaxed">
            {isPlum &&
              mode === "register" &&
              "Retrouvez vos demandes de devis, vos formations et le suivi de vos équipes."}
            {isPlum &&
              mode === "login" &&
              "Connectez-vous avec votre adresse e-mail et votre mot de passe professionnels."}
            {!isPlum &&
              mode === "register" &&
              "Réservez vos accompagnements individuels et retrouvez vos guides numériques."}
            {!isPlum &&
              mode === "login" &&
              "Accédez à votre espace personnel, vos rendez-vous et vos guides Joy Food®."}
          </p>
        </div>

        {/* Onglets Se connecter / S'inscrire */}
        {(mode === "login" || mode === "register") && (
          <div className="grid grid-cols-2 bg-[#f5f1e8] p-1 rounded-full border border-[#e4ded0] mb-6">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                mode === "login"
                  ? isPlum
                    ? "bg-[#463256] text-white"
                    : "bg-[#124837] text-white"
                  : "text-[#18221e]"
              }`}
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                mode === "register"
                  ? isPlum
                    ? "bg-[#463256] text-white"
                    : "bg-[#124837] text-white"
                  : "text-[#18221e]"
              }`}
            >
              S’inscrire
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm">
            {errorMsg}
          </div>
        )}

        {resetSent && (
          <div className="mb-5 p-4 rounded-2xl bg-[#faf8f3] border-l-3 border-l-[#124837] text-sm text-[#33403b]">
            Un e-mail de réinitialisation vient d’être envoyé à{" "}
            <strong>{email}</strong>.
          </div>
        )}

        {pendingAdminSent ? (
          <div className="p-6 rounded-2xl bg-[#f8f6fb] border border-[#e2d9ea] text-[15px] space-y-3 text-center">
            <h3 className="font-heading text-xl font-medium text-[#463256]">
              Demande transmise à l’administrateur
            </h3>
            <p className="text-sm text-[#33403b] leading-relaxed">
              Votre demande d’inscription pour <strong>{companyName}</strong>{" "}
              (sans SIRET) a bien été envoyée. Vous recevrez une confirmation à{" "}
              <strong>{email}</strong> dès validation.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {universe === "entreprise" && mode === "register" && (
              <div className="bg-[#f8f6fb] border border-[#e2d9ea] rounded-2xl p-4 space-y-3.5">
                <div>
                  <label className="block text-sm font-semibold text-[#463256] mb-1.5">
                    Nom de l’entreprise *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="organization"
                    placeholder="Nom de votre société"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-4 py-3 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                  />
                </div>

                {!hasNoSiretYet && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-sm font-semibold text-[#463256]">
                        Numéro SIRET (14 chiffres) *
                      </label>
                      <span
                        className={`text-xs font-semibold ${
                          isValidSiret(siret) ? "text-emerald-700" : "text-[#5b6963]"
                        }`}
                      >
                        {siret.replace(/\D/g, "").length} / 14
                      </span>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={17}
                      required
                      placeholder="123 456 789 00012"
                      value={siret}
                      onChange={(e) => setSiret(formatSiretInput(e.target.value))}
                      className="w-full px-4 py-3 border border-[#dcd5c5] rounded-xl text-[15px] bg-white tracking-wide"
                    />
                  </div>
                )}

                <label className="flex items-start gap-2.5 text-sm text-[#33403b] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={hasNoSiretYet}
                    onChange={(e) => setHasNoSiretYet(e.target.checked)}
                    className="mt-1 accent-[#463256]"
                  />
                  <span>
                    Je n’ai pas encore de numéro SIRET (société en cours d’immatriculation).
                  </span>
                </label>

                {hasNoSiretYet && (
                  <div>
                    <label className="block text-sm font-semibold text-[#463256] mb-1.5">
                      Message à l’administrateur *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Précisez votre activité et votre besoin..."
                      value={adminMessage}
                      onChange={(e) => setAdminMessage(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dcd5c5] rounded-xl text-[15px] bg-white"
                    />
                  </div>
                )}
              </div>
            )}

            {(mode === "register" || mode === "complete-phone") && (
              <div>
                <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                  {universe === "entreprise"
                    ? "Prénom et Nom du responsable *"
                    : "Prénom et Nom *"}
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Prénom et Nom"
                  value={fullName}
                  onChange={(e) => setFullName(sanitizePersonNameInput(e.target.value))}
                  className="w-full px-4 py-3.5 border border-[#dcd5c5] rounded-xl text-[15px]"
                />
              </div>
            )}

            {mode !== "complete-phone" && (
              <div>
                <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                  Adresse e-mail *
                </label>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  placeholder="nom@domaine.fr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value.trim())}
                  className="w-full px-4 py-3.5 border border-[#dcd5c5] rounded-xl text-[15px]"
                />
              </div>
            )}

            {(mode === "register" || mode === "complete-phone") && (
              <div>
                <label className="block text-sm font-semibold text-[#18221e] mb-1.5">
                  Téléphone mobile *
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={22}
                  required
                  placeholder="+262 692 00 00 00"
                  value={phone}
                  onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                  className="w-full px-4 py-3.5 border border-[#dcd5c5] rounded-xl text-[15px]"
                />
              </div>
            )}

            {(mode === "login" || mode === "register") && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-semibold text-[#18221e]">
                    Mot de passe *
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-sm font-medium text-[#96763f] hover:text-[#124837] cursor-pointer"
                    >
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-4 pr-11 py-3.5 border border-[#dcd5c5] rounded-xl text-[15px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#5b6963] hover:text-[#124837] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4.5 h-4.5" />
                    ) : (
                      <Eye className="w-4.5 h-4.5" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`w-full text-white font-semibold text-[15px] py-4 rounded-full transition-colors cursor-pointer mt-2 ${
                isPlum
                  ? "bg-[#463256] hover:bg-[#332340]"
                  : "bg-[#124837] hover:bg-[#0b3326]"
              }`}
            >
              {submitting
                ? "Chargement..."
                : mode === "login"
                ? isPlum
                  ? "Accéder à l’espace Entreprises →"
                  : "Se connecter →"
                : mode === "register" &&
                  universe === "entreprise" &&
                  hasNoSiretYet
                ? "Envoyer ma demande →"
                : mode === "register"
                ? "Créer mon compte →"
                : mode === "complete-phone"
                ? "Enregistrer et continuer →"
                : "Envoyer le lien de réinitialisation →"}
            </button>

            {/* Bouton Google uniquement pour Particulier */}
            {universe === "particulier" && (mode === "login" || mode === "register") && (
            <>
                <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className="w-full bg-white hover:bg-[#fbf9f4] text-[#141f1b] font-semibold text-sm py-3 px-4 rounded-full border border-[#dfd9ca] hover:border-[#b89961] inline-flex items-center justify-center gap-3 shadow-xs transition-all cursor-pointer mb-5"
                >
                <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24">
                    <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                    fill="#34A853"
                    d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.26 0-6.02-2.2-7-5.16H1.01v3.14C3.05 21.2 7.24 24 12 24Z"
                    />
                    <path
                    fill="#FBBC05"
                    d="M5 14.01c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.15H1.01C.37 7.43 0 8.87 0 10.39s.37 2.96 1.01 4.24l3.99-3.12Z"
                    />
                    <path
                    fill="#EA4335"
                    d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.01 6.85l3.99 3.14c.98-2.96 3.74-5.24 7-5.24Z"
                    />
                </svg>
                <span>Continuer avec Google</span>
                </button>
            </>
            )}
          </form>
        )}

        {mode === "forgot" && (
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f4a38] hover:text-[#9e7d43] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Retour à la connexion
            </button>
          </div>
        )}
      </div>
    </div>
  );
}