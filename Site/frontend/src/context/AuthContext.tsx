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
  verifyPasswordResetCode,
  confirmPasswordReset,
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

export type AccountRole = "particulier" | "entreprise" | "admin" | "superadmin";
export type ApprovalStatus = "approved" | "pending" | "rejected";

export interface UserProfile {
  uid: string;
  role: AccountRole;
  roles: AccountRole[];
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
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isEntreprise: boolean;
  isParticulier: boolean;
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
  verifyResetCode: (oobCode: string) => Promise<string>;
  confirmResetPassword: (oobCode: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  unsubscribeAccount: (passwordForReauth?: string) => Promise<void>;
}

const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL)
  .trim()
  .toLowerCase();

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function normalizeSiret(raw: string): string {
  return raw.replace(/\s+/g, "").trim();
}

export function isValidSiretFormat(raw: string): boolean {
  return /^\d{14}$/.test(normalizeSiret(raw));
}

function resolveRoleAndRoles(
  rawRole: unknown,
  email: string
): { role: AccountRole; roles: AccountRole[] } {
  const isSuperAdminAccount =
    email.trim().toLowerCase() === ADMIN_EMAIL || rawRole === "superadmin";

  if (isSuperAdminAccount) {
    return {
      role: "superadmin",
      roles: ["superadmin", "admin", "entreprise", "particulier"],
    };
  }

  if (rawRole === "admin") {
    return {
      role: "admin",
      roles: ["admin", "entreprise", "particulier"],
    };
  }

  if (rawRole === "entreprise") {
    return {
      role: "entreprise",
      roles: ["entreprise"],
    };
  }

  return {
    role: "particulier",
    roles: ["particulier"],
  };
}

function buildUserProfile(
  firebaseUser: User,
  data?: Record<string, any>
): UserProfile {
  const email = (data?.email || firebaseUser.email || "").trim();
  const { role, roles } = resolveRoleAndRoles(data?.role, email);

  return {
    uid: firebaseUser.uid,
    role,
    roles,
    fullName:
      data?.fullName ||
      firebaseUser.displayName ||
      (role === "admin" ? "Administrateur" : ""),
    email,
    phone: data?.phone || firebaseUser.phoneNumber || "",
    companyName: data?.companyName || "",
    siret: data?.siret || "",
    approvalStatus:
      role === "admin"
        ? "approved"
        : (data?.approvalStatus as ApprovalStatus) || "approved",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const syncAdminRolesInDb = async (
    firebaseUser: User,
    existingData?: Record<string, any>
  ) => {
    const email = (firebaseUser.email || "").trim().toLowerCase();
    const isAdminAccount =
      email === ADMIN_EMAIL || existingData?.role === "admin";

    if (!isAdminAccount) return;

    const alreadySynced =
      existingData?.role === "admin" &&
      Array.isArray(existingData?.roles) &&
      existingData.roles.includes("admin") &&
      existingData.roles.includes("entreprise") &&
      existingData.roles.includes("particulier");

    if (!alreadySynced) {
      await setDoc(
        doc(db, "users", firebaseUser.uid),
        {
          uid: firebaseUser.uid,
          role: "admin",
          roles: ["admin", "entreprise", "particulier"],
          fullName:
            existingData?.fullName ||
            firebaseUser.displayName ||
            "Administrateur",
          email: existingData?.email || firebaseUser.email || ADMIN_EMAIL,
          phone: existingData?.phone || firebaseUser.phoneNumber || "",
          approvalStatus: "approved",
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const snap = await getDoc(doc(db, "users", firebaseUser.uid));
          const data = snap.exists()
            ? (snap.data() as Record<string, any>)
            : undefined;
          await syncAdminRolesInDb(firebaseUser, data);
          setProfile(buildUserProfile(firebaseUser, data));
        } catch {
          setProfile(buildUserProfile(firebaseUser));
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
    const data = snap.exists() ? (snap.data() as Record<string, any>) : undefined;

    await syncAdminRolesInDb(cred.user, data);
    const resolvedProfile = buildUserProfile(cred.user, data);
    setProfile(resolvedProfile);
    return resolvedProfile.role;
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
    const data = snap.exists() ? (snap.data() as Record<string, any>) : undefined;

    const resolvedProfile = buildUserProfile(cred.user, data);

    if (!snap.exists() && resolvedProfile.role !== "admin") {
      await signOut(auth);
      throw new Error("Aucun profil entreprise trouvé pour ce compte.");
    }

    if (
      resolvedProfile.role !== "entreprise" &&
      resolvedProfile.role !== "admin"
    ) {
      await signOut(auth);
      throw new Error("Ce compte est enregistré en tant que Particulier.");
    }

    if (
      resolvedProfile.role !== "admin" &&
      data?.approvalStatus === "pending"
    ) {
      await signOut(auth);
      throw new Error(
        "Votre inscription entreprise sans SIRET est en cours de validation par l’administrateur."
      );
    }

    if (
      resolvedProfile.role !== "admin" &&
      data?.approvalStatus === "rejected"
    ) {
      await signOut(auth);
      throw new Error(
        "Votre demande d’inscription entreprise n’a pas été approuvée par l’administrateur."
      );
    }

    await syncAdminRolesInDb(cred.user, data);
    setProfile(resolvedProfile);
    return resolvedProfile.role;
  };

  const loginWithGoogle = async (): Promise<{ needsPhone: boolean }> => {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    const firebaseUser = cred.user;

    const userRef = doc(db, "users", firebaseUser.uid);
    const snap = await getDoc(userRef);

    if (snap.exists() && snap.data().phone) {
      const data = snap.data() as Record<string, any>;
      await syncAdminRolesInDb(firebaseUser, data);
      const resolvedProfile = buildUserProfile(firebaseUser, data);
      setProfile(resolvedProfile);
      return { needsPhone: false };
    }

    const initialProfile = buildUserProfile(
      firebaseUser,
      snap.exists() ? (snap.data() as Record<string, any>) : undefined
    );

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

    const { role, roles } = resolveRoleAndRoles(
      profile?.role,
      currentUser.email || ""
    );

    const updatedProfile: UserProfile = {
      uid: currentUser.uid,
      role,
      roles,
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

    const { role, roles } = resolveRoleAndRoles("particulier", email.trim());

    const newProfile: UserProfile = {
      uid: cred.user.uid,
      role,
      roles,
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

    const { role, roles } = resolveRoleAndRoles("entreprise", email.trim());
    const status: ApprovalStatus =
      role === "admin" ? "approved" : hasNoSiretYet ? "pending" : "approved";

    const newProfile: UserProfile = {
      uid: cred.user.uid,
      role,
      roles,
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

    if (hasNoSiretYet && role !== "admin") {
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
    const cleanEmail = email.trim();
    auth.languageCode = "fr";
    const continueUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/connexion?mode=login`
        : undefined;

    if (continueUrl) {
      try {
        await sendPasswordResetEmail(auth, cleanEmail, {
          url: continueUrl,
          handleCodeInApp: false,
        });
        return;
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code;
        if (
          code !== "auth/unauthorized-continue-uri" &&
          code !== "auth/invalid-continue-uri"
        ) {
          throw err;
        }
      }
    }

    await sendPasswordResetEmail(auth, cleanEmail);
  };

  const verifyResetCode = async (oobCode: string): Promise<string> => {
    return await verifyPasswordResetCode(auth, oobCode);
  };

  const confirmResetPassword = async (
    oobCode: string,
    newPassword: string
  ): Promise<void> => {
    await confirmPasswordReset(auth, oobCode, newPassword);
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

  const isSuperAdmin =
    profile?.role === "superadmin" ||
    (Boolean(user?.email) && user!.email!.trim().toLowerCase() === ADMIN_EMAIL);
  const isAdmin = isSuperAdmin || profile?.role === "admin";
  const isEntreprise = isAdmin || profile?.role === "entreprise";
  const isParticulier = isAdmin || profile?.role === "particulier";

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isSuperAdmin,
        isAdmin,
        isEntreprise,
        isParticulier,
        login,
        loginEntreprise,
        loginWithGoogle,
        updateUserPhone,
        register,
        registerEntreprise,
        resetPassword,
        verifyResetCode,
        confirmResetPassword,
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