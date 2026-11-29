import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Mail,
  Lock,
  User,
  Phone,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Building2,
  FileText,
  Send,
} from "lucide-react";
import { useAuth, type AccountRole } from "../context/AuthContext";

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
    if (explicitRedirect) return explicitRedirect;
    if (role === "entreprise" || role === "admin") return "/entreprises";
    return "/particuliers";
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
    <div className="min-h-[calc(100svh-84px)] bg-gradient-to-br from-[#fbf9f4] via-[#f5f0e4] to-white py-14 md:py-20 px-5">
      <div className="max-w-[520px] mx-auto bg-white border border-[#dfd9ca] rounded-[26px] p-7 sm:p-10 shadow-md">
        {/* Sélecteur Particulier vs Entreprise */}
        {(mode === "login" || mode === "register") && (
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#f7f4ec] border border-[#dfd9ca] mb-6">
            <button
              type="button"
              onClick={() => switchUniverse("particulier")}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                universe === "particulier"
                  ? "bg-white text-[#0f4a38] shadow-xs border border-[#b89961]"
                  : "text-[#52605b] hover:text-[#141f1b]"
              }`}
            >
              <User className="w-4 h-4" />
              Particulier
            </button>
            <button
              type="button"
              onClick={() => switchUniverse("entreprise")}
              className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                universe === "entreprise"
                  ? "bg-[#452e57] text-white shadow-xs"
                  : "text-[#52605b] hover:text-[#452e57]"
              }`}
            >
              <Building2 className="w-4 h-4" />
              Entreprise (B2B)
            </button>
          </div>
        )}

        <div className="text-center mb-6">
          <span
            className={`block text-xs font-bold tracking-[0.18em] uppercase mb-2 ${
              isPlum ? "text-[#452e57]" : "text-[#9e7d43]"
            }`}
          >
            {isPlum
              ? "Espace Professionnel & Entreprises"
              : "Espace Personnel JoYu Science"}
          </span>
          <h1
            className={`font-heading text-2xl sm:text-3xl font-semibold ${
              isPlum ? "text-[#452e57]" : "text-[#0f4a38]"
            }`}
          >
            {mode === "login" && (isPlum ? "Connexion Entreprise" : "Connexion")}
            {mode === "register" &&
              (isPlum ? "Créer un compte Entreprise" : "Créer un compte")}
            {mode === "forgot" && "Mot de passe oublié"}
            {mode === "complete-phone" && "Finalisez votre profil"}
          </h1>
          <p className="text-xs sm:text-sm text-[#52605b] mt-2 leading-relaxed">
            {isPlum &&
              mode === "register" &&
              "Accédez à l’ensemble des formations, séminaires et accompagnements B2B, inscrivez vos collaborateurs et recevez vos devis."}
            {isPlum &&
              mode === "login" &&
              "Connectez-vous avec votre adresse e-mail et votre mot de passe professionnels."}
            {!isPlum &&
              mode === "register" &&
              "Accédez à vos accompagnements individuels, retraites et éditions numériques Joy Food®."}
            {!isPlum &&
              mode === "login" &&
              "Accédez à votre espace particulier, vos rendez-vous et vos iBooks Joy Food®."}
          </p>
        </div>

        {/* Onglets Se connecter / S'inscrire */}
        {(mode === "login" || mode === "register") && (
          <div className="grid grid-cols-2 bg-[#f7f4ec] p-1 rounded-full border border-[#dfd9ca] mb-6">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                mode === "login"
                  ? isPlum
                    ? "bg-[#452e57] text-white shadow-xs"
                    : "bg-[#0f4a38] text-white shadow-xs"
                  : "text-[#141f1b]"
              }`}
            >
              Se connecter
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                mode === "register"
                  ? isPlum
                    ? "bg-[#452e57] text-white shadow-xs"
                    : "bg-[#0f4a38] text-white shadow-xs"
                  : "text-[#141f1b]"
              }`}
            >
              S’inscrire
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {resetSent && (
          <div className="mb-5 p-4 rounded-2xl bg-[#f7f4ec] border-l-4 border-l-[#0f4a38] text-xs sm:text-sm flex items-start gap-2.5">
            <CheckCircle2 className="w-4.5 h-4.5 text-[#0f4a38] shrink-0 mt-0.5" />
            <span>
              Un e-mail de réinitialisation vient d’être envoyé à{" "}
              <strong>{email}</strong>.
            </span>
          </div>
        )}

        {pendingAdminSent ? (
          <div className="p-6 rounded-2xl bg-[#f3edf7] border-2 border-[#452e57] text-sm space-y-3 text-center">
            <Send className="w-8 h-8 text-[#452e57] mx-auto" />
            <h3 className="font-heading text-lg font-bold text-[#452e57]">
              Demande transmise à l’administrateur
            </h3>
            <p className="text-xs sm:text-sm text-[#141f1b] leading-relaxed">
              Votre demande d’inscription pour <strong>{companyName}</strong>{" "}
              (sans SIRET) ainsi que votre message ont bien été envoyés. Vous
              recevrez une confirmation à <strong>{email}</strong> dès
              validation par notre équipe.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* CHAMPS ENTREPRISE UNIQUEMENT LORS DE L'INSCRIPTION (la connexion utilise uniquement e-mail + mot de passe) */}
            {universe === "entreprise" && mode === "register" && (
              <div className="bg-[#fbf9fc] border border-[#452e57]/25 rounded-2xl p-4 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#452e57] mb-1.5">
                    Nom de l’entreprise *
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#452e57] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      placeholder="Nom de votre société"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full pl-11 pr-4 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white focus:outline-none focus:border-[#452e57]"
                    />
                  </div>
                </div>

                {!hasNoSiretYet && (
                  <div>
                    <label className="block text-xs font-bold text-[#452e57] mb-1.5">
                      Numéro SIRET (14 chiffres) *
                    </label>
                    <div className="relative">
                      <FileText className="w-4 h-4 text-[#452e57] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder="123 456 789 00012"
                        value={siret}
                        onChange={(e) => setSiret(e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 border border-[#dfd9ca] rounded-xl text-sm bg-white focus:outline-none focus:border-[#452e57]"
                      />
                    </div>
                  </div>
                )}

                <label className="flex items-start gap-2.5 text-xs text-[#141f1b] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={hasNoSiretYet}
                    onChange={(e) => setHasNoSiretYet(e.target.checked)}
                    className="mt-0.5 accent-[#452e57]"
                  />
                  <span>
                    <strong>Je n’ai pas encore de numéro SIRET</strong> (société
                    en cours d’immatriculation — envoyer un message de
                    validation à l’administrateur).
                  </span>
                </label>

                {hasNoSiretYet && (
                  <div>
                    <label className="block text-xs font-bold text-[#452e57] mb-1.5">
                      Message à l’administrateur *
                    </label>
                    <textarea
                      required
                      rows={3}
                      placeholder="Précisez votre activité, le statut de création de votre entreprise et votre besoin..."
                      value={adminMessage}
                      onChange={(e) => setAdminMessage(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-[#dfd9ca] rounded-xl text-xs sm:text-sm bg-white focus:outline-none focus:border-[#452e57]"
                    />
                  </div>
                )}
              </div>
            )}

            {(mode === "register" || mode === "complete-phone") && (
              <div>
                <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                  {universe === "entreprise"
                    ? "Prénom et Nom du responsable / commanditaire *"
                    : "Prénom et Nom *"}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#52605b] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Prénom et Nom"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 border border-[#dfd9ca] rounded-2xl text-sm focus:outline-none focus:border-[#0f4a38]"
                  />
                </div>
              </div>
            )}

            {mode !== "complete-phone" && (
              <div>
                <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                  Adresse e-mail *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#52605b] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="nom@domaine.fr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 border border-[#dfd9ca] rounded-2xl text-sm focus:outline-none focus:border-[#0f4a38]"
                  />
                </div>
              </div>
            )}

            {(mode === "register" || mode === "complete-phone") && (
              <div>
                <label className="block text-xs font-bold text-[#141f1b] mb-1.5">
                  Numéro de téléphone mobile *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#52605b] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    placeholder="+262 692 00 00 00"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 border border-[#dfd9ca] rounded-2xl text-sm focus:outline-none focus:border-[#0f4a38]"
                  />
                </div>
              </div>
            )}

            {(mode === "login" || mode === "register") && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-[#141f1b]">
                    Mot de passe *
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-semibold text-[#9e7d43] hover:text-[#0f4a38] cursor-pointer"
                    >
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#52605b] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-11 py-3 border border-[#dfd9ca] rounded-2xl text-sm focus:outline-none focus:border-[#0f4a38]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    title={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#52605b] hover:text-[#0f4a38] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`w-full text-white font-bold text-sm py-3.5 rounded-full border border-[#b89961] shadow-md transition-all cursor-pointer mt-2 ${
                isPlum
                  ? "bg-[#452e57] hover:bg-[#311f3f]"
                  : "bg-[#0f4a38] hover:bg-[#093124]"
              }`}
            >
              {submitting
                ? "Chargement..."
                : mode === "login"
                ? isPlum
                  ? "Accéder à l’espace Entreprises →"
                  : "Accéder à l’espace Particuliers →"
                : mode === "register" &&
                  universe === "entreprise" &&
                  hasNoSiretYet
                ? "Envoyer ma demande à l’administrateur →"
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