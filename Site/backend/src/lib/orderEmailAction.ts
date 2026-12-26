import { getAuth } from "firebase-admin/auth";
import { getAdminDb } from "./firebaseAdmin";

export type OrderEmailInput = {
  email: string;
  hasPersonalSpace: boolean;
  downloadFileName?: string | null;
  orderId: string;
};

export type ResolvedActionButton = {
  label: string;
  url: string;
};

function getFrontendBaseUrl(): string {
  return (
    process.env.FRONTEND_PUBLIC_URL?.trim().replace(/\/+$/, "") ||
    "https://joyuscience.com"
  );
}

function getBackendBaseUrl(): string {
  return (
    process.env.BACKEND_PUBLIC_URL?.trim().replace(/\/+$/, "") ||
    "https://joyuscience.onrender.com"
  );
}

export function resolveActionButton(
  input: OrderEmailInput
): ResolvedActionButton {
  const cleanFileName = input.downloadFileName?.trim();
  const frontendUrl = getFrontendBaseUrl();
  const backendUrl = getBackendBaseUrl();

  if (input.hasPersonalSpace) {
    return {
      label: "Accéder à mon espace",
      url: `${frontendUrl}/mon-espace`,
    };
  }

  if (cleanFileName) {
    const encodedFile = encodeURIComponent(cleanFileName);
    const encodedOrder = encodeURIComponent(input.orderId);
    return {
      label: "Télécharger mon produit",
      url: `${backendUrl}/api/download?file=${encodedFile}&order=${encodedOrder}`,
    };
  }

  return {
    label: "Télécharger mon produit / Accéder à mon espace",
    url: `${frontendUrl}/mon-espace`,
  };
}

/**
 * Vérifie dans Firebase (collection `users` + Firebase Auth) si un espace personnel
 * existe pour l'adresse e-mail donnée.
 * Retourne `null` si Firebase Admin n'est pas disponible dans l'environnement.
 */
export async function checkHasPersonalSpaceInFirebase(
  email: string
): Promise<boolean | null> {
  const rawEmail = email.trim();
  const lowerEmail = rawEmail.toLowerCase();
  if (!rawEmail) return false;

  try {
    const db = getAdminDb();

    // 1. Vérifier dans Firestore `users` (email exact puis en minuscules)
    const exactSnap = await db
      .collection("users")
      .where("email", "==", rawEmail)
      .limit(1)
      .get();
    if (!exactSnap.empty) return true;

    if (lowerEmail !== rawEmail) {
      const lowerSnap = await db
        .collection("users")
        .where("email", "==", lowerEmail)
        .limit(1)
        .get();
      if (!lowerSnap.empty) return true;
    }

    // 2. Vérifier dans Firebase Auth
    try {
      await getAuth().getUserByEmail(lowerEmail);
      return true;
    } catch (authErr: unknown) {
      const code =
        typeof authErr === "object" && authErr !== null && "code" in authErr
          ? String((authErr as { code?: unknown }).code)
          : "";
      if (code === "auth/user-not-found") {
        return false;
      }
      // Si Firebase Auth n'est pas joignable, on se base sur le résultat Firestore (absent)
      return false;
    }
  } catch (err) {
    console.warn(
      "[orderEmailAction] Vérification espace personnel Firebase indisponible:",
      err
    );
    return null;
  }
}

export interface ProductDownloadInfo {
  downloadFileName: string | null;
  downloadUrl: string | null;
}

/**
 * Recherche la propriété `downloadFileName` (et `downloadUrl`) d'un produit dans Firebase
 * à partir de son `productId`, `orderId` (référence dans `purchases`) ou `offerTitle`.
 */
export async function findProductDownloadInfoInFirebase(params: {
  productId?: string | null;
  offerTitle?: string | null;
  orderId?: string | null;
  downloadFileName?: string | null;
}): Promise<ProductDownloadInfo> {
  const initialFileName = params.downloadFileName?.trim() || null;

  try {
    const db = getAdminDb();

    // 1. Lookup direct par ID de document dans `products`
    const cleanProductId = params.productId?.trim();
    if (cleanProductId) {
      const docSnap = await db.collection("products").doc(cleanProductId).get();
      if (docSnap.exists) {
        const data = docSnap.data() || {};
        const fn =
          typeof data.downloadFileName === "string" &&
          data.downloadFileName.trim()
            ? data.downloadFileName.trim()
            : initialFileName;
        const url =
          typeof data.downloadUrl === "string" && data.downloadUrl.trim()
            ? data.downloadUrl.trim()
            : null;
        if (fn || url) {
          return { downloadFileName: fn, downloadUrl: url };
        }
      }

      const byFieldSnap = await db
        .collection("products")
        .where("id", "==", cleanProductId)
        .limit(1)
        .get();
      if (!byFieldSnap.empty) {
        const data = byFieldSnap.docs[0].data() || {};
        const fn =
          typeof data.downloadFileName === "string" &&
          data.downloadFileName.trim()
            ? data.downloadFileName.trim()
            : initialFileName;
        const url =
          typeof data.downloadUrl === "string" && data.downloadUrl.trim()
            ? data.downloadUrl.trim()
            : null;
        if (fn || url) {
          return { downloadFileName: fn, downloadUrl: url };
        }
      }
    }

    // 2. Lookup par `downloadFileName` dans `products`
    if (initialFileName) {
      const byFileSnap = await db
        .collection("products")
        .where("downloadFileName", "==", initialFileName)
        .limit(1)
        .get();
      if (!byFileSnap.empty) {
        const data = byFileSnap.docs[0].data() || {};
        return {
          downloadFileName: initialFileName,
          downloadUrl:
            typeof data.downloadUrl === "string" && data.downloadUrl.trim()
              ? data.downloadUrl.trim()
              : null,
        };
      }
    }

    // 3. Lookup dans `purchases` via la référence de commande (`orderId`)
    const cleanOrderId = params.orderId?.trim();
    if (cleanOrderId) {
      const purchaseSnap = await db
        .collection("purchases")
        .where("reference", "==", cleanOrderId)
        .limit(5)
        .get();

      for (const docItem of purchaseSnap.docs) {
        const data = docItem.data() || {};
        const fn =
          typeof data.downloadFileName === "string" &&
          data.downloadFileName.trim()
            ? data.downloadFileName.trim()
            : null;
        const url =
          typeof data.downloadUrl === "string" && data.downloadUrl.trim()
            ? data.downloadUrl.trim()
            : null;

        if (initialFileName && fn && fn !== initialFileName) {
          continue;
        }
        if (fn || url) {
          return {
            downloadFileName: fn || initialFileName,
            downloadUrl: url,
          };
        }

        // Si l'achat contient un productId mais pas encore downloadFileName, vérifier le produit
        if (typeof data.productId === "string" && data.productId.trim()) {
          const prodDoc = await db
            .collection("products")
            .doc(data.productId.trim())
            .get();
          if (prodDoc.exists) {
            const pData = prodDoc.data() || {};
            const pFn =
              typeof pData.downloadFileName === "string" &&
              pData.downloadFileName.trim()
                ? pData.downloadFileName.trim()
                : initialFileName;
            const pUrl =
              typeof pData.downloadUrl === "string" && pData.downloadUrl.trim()
                ? pData.downloadUrl.trim()
                : null;
            if (pFn || pUrl) {
              return { downloadFileName: pFn, downloadUrl: pUrl };
            }
          }
        }
      }
    }

    // 4. Lookup par titre d'offre dans `products`
    const cleanTitle = params.offerTitle?.trim();
    if (cleanTitle) {
      const byTitleSnap = await db
        .collection("products")
        .where("title", "==", cleanTitle)
        .limit(1)
        .get();
      if (!byTitleSnap.empty) {
        const data = byTitleSnap.docs[0].data() || {};
        const fn =
          typeof data.downloadFileName === "string" &&
          data.downloadFileName.trim()
            ? data.downloadFileName.trim()
            : initialFileName;
        const url =
          typeof data.downloadUrl === "string" && data.downloadUrl.trim()
            ? data.downloadUrl.trim()
            : null;
        if (fn || url) {
          return { downloadFileName: fn, downloadUrl: url };
        }
      }
    }
  } catch (err) {
    console.warn(
      "[orderEmailAction] Lookup produit Firebase indisponible:",
      err
    );
  }

  return {
    downloadFileName: initialFileName,
    downloadUrl: null,
  };
}
