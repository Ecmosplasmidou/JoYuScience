import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signOut,
  deleteUser,
  updateProfile,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";

export type AccountRole = "particulier" | "entreprise" | "admin";
export type ApprovalStatus = "approved" | "pending" | "rejected";

export interface UserProfile {
  uid: string;
  role: AccountRole;
  fullName: string;
  email: string;
  phone: string;
  companyName?: string;
  siret?: string;
  approvalStatus?: ApprovalStatus;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AccountRole>;
  loginEntreprise: (data: {
    email: string;
    password: string;
  }) => Promise<AccountRole>;
  loginWithGoogle: () => Promise<{ needsPhone: boolean }>;
  updateUserPhone: (phone: string, fullName?: string) => Promise<void>;
  register: (data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  registerEntreprise: (data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    companyName: string;
    siret: string;
    hasNoSiretYet: boolean;
    adminMessage?: string;
  }) => Promise<{ pendingApproval: boolean }>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  unsubscribeAccount: (passwordForReauth?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function normalizeSiret(raw: string): string {
  return raw.replace(/\s+/g, "").trim();
}

export function isValidSiretFormat(raw: string): boolean {
  return /^\d{14}$/.test(normalizeSiret(raw));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const snap = await getDoc(doc(db, "users", firebaseUser.uid));
          if (snap.exists()) {
            const data = snap.data();
            setProfile({
              uid: firebaseUser.uid,
              role: (data.role as AccountRole) || "particulier",
              fullName: data.fullName || firebaseUser.displayName || "",
              email: data.email || firebaseUser.email || "",
              phone: data.phone || "",
              companyName: data.companyName || "",
              siret: data.siret || "",
              approvalStatus: (data.approvalStatus as ApprovalStatus) || "approved",
            });
          } else {
            setProfile({
              uid: firebaseUser.uid,
              role: "particulier",
              fullName: firebaseUser.displayName || "",
              email: firebaseUser.email || "",
              phone: firebaseUser.phoneNumber || "",
              approvalStatus: "approved",
            });
          }
        } catch {
          setProfile({
            uid: firebaseUser.uid,
            role: "particulier",
            fullName: firebaseUser.displayName || "",
            email: firebaseUser.email || "",
            phone: firebaseUser.phoneNumber || "",
            approvalStatus: "approved",
          });
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<AccountRole> => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const snap = await getDoc(doc(db, "users", cred.user.uid));
    if (snap.exists()) {
      const data = snap.data();
      const role = (data.role as AccountRole) || "particulier";
      setProfile({
        uid: cred.user.uid,
        role,
        fullName: data.fullName || cred.user.displayName || "",
        email: data.email || cred.user.email || "",
        phone: data.phone || "",
        companyName: data.companyName || "",
        siret: data.siret || "",
        approvalStatus: (data.approvalStatus as ApprovalStatus) || "approved",
      });
      return role;
    }
    return "particulier";
  };

  const loginEntreprise = async ({
    email,
    password,
  }: {
    email: string;
    password: string;
  }): Promise<AccountRole> => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const snap = await getDoc(doc(db, "users", cred.user.uid));

    if (!snap.exists()) {
      await signOut(auth);
      throw new Error("Aucun profil entreprise trouvé pour ce compte.");
    }

    const data = snap.data();
    const role = (data.role as AccountRole) || "particulier";

    if (role !== "entreprise" && role !== "admin") {
      await signOut(auth);
      throw new Error("Ce compte est enregistré en tant que Particulier.");
    }

    if (data.approvalStatus === "pending") {
      await signOut(auth);
      throw new Error(
        "Votre inscription entreprise sans SIRET est en cours de validation par l’administrateur."
      );
    }

    if (data.approvalStatus === "rejected") {
      await signOut(auth);
      throw new Error(
        "Votre demande d’inscription entreprise n’a pas été approuvée par l’administrateur."
      );
    }

    setProfile({
      uid: cred.user.uid,
      role,
      fullName: data.fullName || cred.user.displayName || "",
      email: data.email || cred.user.email || "",
      phone: data.phone || "",
      companyName: data.companyName || "",
      siret: data.siret || "",
      approvalStatus: (data.approvalStatus as ApprovalStatus) || "approved",
    });

    return role;
  };

  const loginWithGoogle = async (): Promise<{ needsPhone: boolean }> => {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    const firebaseUser = cred.user;

    const userRef = doc(db, "users", firebaseUser.uid);
    const snap = await getDoc(userRef);

    if (snap.exists() && snap.data().phone) {
      const data = snap.data();
      setProfile({
        uid: firebaseUser.uid,
        role: (data.role as AccountRole) || "particulier",
        fullName: data.fullName || firebaseUser.displayName || "",
        email: data.email || firebaseUser.email || "",
        phone: data.phone,
        companyName: data.companyName || "",
        siret: data.siret || "",
        approvalStatus: (data.approvalStatus as ApprovalStatus) || "approved",
      });
      return { needsPhone: false };
    }

    const initialProfile: UserProfile = {
      uid: firebaseUser.uid,
      role: "particulier",
      fullName: firebaseUser.displayName || "",
      email: firebaseUser.email || "",
      phone: firebaseUser.phoneNumber || "",
      approvalStatus: "approved",
    };

    await setDoc(
      userRef,
      {
        ...initialProfile,
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );

    setProfile(initialProfile);
    return { needsPhone: !initialProfile.phone };
  };

  const updateUserPhone = async (phone: string, fullName?: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error("Utilisateur non connecté.");

    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.length < 8) {
      throw new Error("Veuillez saisir un numéro de téléphone valide.");
    }

    const updatedName = (
      fullName ||
      profile?.fullName ||
      currentUser.displayName ||
      ""
    ).trim();
    if (updatedName && updatedName !== currentUser.displayName) {
      await updateProfile(currentUser, { displayName: updatedName });
    }

    const updatedProfile: UserProfile = {
      uid: currentUser.uid,
      role: profile?.role || "particulier",
      fullName: updatedName,
      email: currentUser.email || "",
      phone: cleanPhone,
      companyName: profile?.companyName || "",
      siret: profile?.siret || "",
      approvalStatus: profile?.approvalStatus || "approved",
    };

    await setDoc(
      doc(db, "users", currentUser.uid),
      {
        ...updatedProfile,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    setProfile(updatedProfile);
  };

  const register = async ({
    fullName,
    email,
    phone,
    password,
  }: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.length < 8) {
      throw new Error(
        "Le numéro de téléphone est obligatoire pour recevoir vos rappels de séance."
      );
    }

    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: fullName.trim() });

    const newProfile: UserProfile = {
      uid: cred.user.uid,
      role: "particulier",
      fullName: fullName.trim(),
      email: email.trim(),
      phone: cleanPhone,
      approvalStatus: "approved",
    };

    await setDoc(doc(db, "users", cred.user.uid), {
      ...newProfile,
      createdAt: serverTimestamp(),
    });

    setProfile(newProfile);
  };

  const registerEntreprise = async ({
    fullName,
    email,
    phone,
    password,
    companyName,
    siret,
    hasNoSiretYet,
    adminMessage,
  }: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    companyName: string;
    siret: string;
    hasNoSiretYet: boolean;
    adminMessage?: string;
  }): Promise<{ pendingApproval: boolean }> => {
    const cleanPhone = phone.trim();
    const cleanSiret = normalizeSiret(siret);

    if (!companyName.trim()) {
      throw new Error("Le nom de l’entreprise est obligatoire.");
    }
    if (!cleanPhone || cleanPhone.length < 8) {
      throw new Error("Le numéro de téléphone professionnel est obligatoire.");
    }
    if (!hasNoSiretYet && !isValidSiretFormat(cleanSiret)) {
      throw new Error(
        "Veuillez saisir un numéro SIRET valide à 14 chiffres, ou cocher l’option sans SIRET."
      );
    }
    if (hasNoSiretYet && (!adminMessage || adminMessage.trim().length < 10)) {
      throw new Error(
        "Veuillez rédiger un court message explicatif à l’administrateur."
      );
    }

    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: fullName.trim() });

    const status: ApprovalStatus = hasNoSiretYet ? "pending" : "approved";

    const newProfile: UserProfile = {
      uid: cred.user.uid,
      role: "entreprise",
      fullName: fullName.trim(),
      email: email.trim(),
      phone: cleanPhone,
      companyName: companyName.trim(),
      siret: hasNoSiretYet ? "" : cleanSiret,
      approvalStatus: status,
    };

    await setDoc(doc(db, "users", cred.user.uid), {
      ...newProfile,
      adminMessage: hasNoSiretYet ? adminMessage?.trim() : null,
      createdAt: serverTimestamp(),
    });

    if (hasNoSiretYet) {
      await addDoc(collection(db, "admin_requests"), {
        userId: cred.user.uid,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: cleanPhone,
        companyName: companyName.trim(),
        message: adminMessage?.trim() || "",
        status: "pending",
        createdAt: serverTimestamp(),
      });
      await signOut(auth);
      setProfile(null);
      return { pendingApproval: true };
    }

    setProfile(newProfile);
    return { pendingApproval: false };
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  const unsubscribeAccount = async (passwordForReauth?: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const isGoogleUser = currentUser.providerData.some(
      (p) => p.providerId === "google.com"
    );

    if (isGoogleUser) {
      await reauthenticateWithPopup(currentUser, new GoogleAuthProvider());
    } else if (passwordForReauth && currentUser.email) {
      const credential = EmailAuthProvider.credential(
        currentUser.email,
        passwordForReauth
      );
      await reauthenticateWithCredential(currentUser, credential);
    }

    await deleteDoc(doc(db, "users", currentUser.uid));
    await deleteUser(currentUser);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        login,
        loginEntreprise,
        loginWithGoogle,
        updateUserPhone,
        register,
        registerEntreprise,
        resetPassword,
        logout,
        unsubscribeAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth doit être utilisé à l'intérieur d'un AuthProvider");
  }
  return ctx;
}