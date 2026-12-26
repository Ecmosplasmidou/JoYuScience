const DEFAULT_PROD_API_URL = "https://joyuscience.onrender.com";

export function getApiBaseUrl(): string {
  const defaultUrl = import.meta.env.DEV
    ? "http://localhost:3000"
    : DEFAULT_PROD_API_URL;
  const raw = (import.meta.env.VITE_API_URL || defaultUrl).trim();
  const withoutTrailingSlash = raw.replace(/\/+$/, "");

  // En développement local, si l'API pointe vers localhost:3000, utiliser le proxy Vite (/api)
  // pour éviter tout blocage CORS navigateur (Firefox/Chrome)
  if (
    import.meta.env.DEV &&
    /^https?:\/\/(localhost|127\.0\.0\.1):3000$/i.test(withoutTrailingSlash)
  ) {
    return "";
  }

  // En production, ne jamais pointer vers localhost / 127.0.0.1
  if (
    !import.meta.env.DEV &&
    /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(
      withoutTrailingSlash
    )
  ) {
    return DEFAULT_PROD_API_URL;
  }

  if (/^https?:\/\//i.test(withoutTrailingSlash)) {
    return withoutTrailingSlash;
  }

  const isLocal =
    withoutTrailingSlash.startsWith("localhost") ||
    withoutTrailingSlash.startsWith("127.0.0.1");

  return `${isLocal ? "http" : "https"}://${withoutTrailingSlash}`;
}

/**
 * Réécrit toute URL /api/... enregistrée avec localhost/127.0.0.1/0.0.0.0
 * vers l'URL publique du backend en production.
 */
export function normalizeBackendUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  const localApiMatch = trimmed.match(
    /^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?::\d+)?(\/api\/.*)$/i
  );
  if (localApiMatch && localApiMatch[1]) {
    return `${getApiBaseUrl()}${localApiMatch[1]}`;
  }

  if (trimmed.startsWith("/api/")) {
    return `${getApiBaseUrl()}${trimmed}`;
  }

  return trimmed;
}

export async function postApiJson<T = Record<string, unknown>>(
  path: string,
  payload: Record<string, unknown>,
  timeoutMs = 45000
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}${normalizedPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false) {
      const errMsg =
        typeof data?.error === "string" && data.error.trim()
          ? data.error.trim()
          : res.status === 502 || res.status === 503 || res.status === 504
          ? "Le serveur backend ne répond pas (vérifiez qu’il est démarré sur le port 3000 ou en ligne sur Render.com)."
          : `Erreur serveur (${res.status})`;
      throw new Error(errMsg);
    }

    return data as T;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        "Le serveur met plus de temps que prévu à répondre (démarrage en cours sur Render). Veuillez réessayer dans quelques secondes."
      );
    }
    if (err instanceof TypeError) {
      throw new Error(
        "Impossible de joindre le serveur de paiement/mailing. En local, lancez le backend (`cd Site/backend && npm run dev`) ; en production, vérifiez VITE_API_URL."
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function uploadMediaFile(
  file: File,
  timeoutMs = 120000
): Promise<{ url: string; fileName: string }> {
  const baseUrl = getApiBaseUrl();
  const formData = new FormData();
  formData.append("file", file);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/api/upload-media`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data?.ok === false || !data?.url) {
      const errMsg =
        typeof data?.error === "string" && data.error.trim()
          ? data.error.trim()
          : `Erreur lors de l’envoi du fichier (${res.status})`;
      throw new Error(errMsg);
    }

    return {
      url: normalizeBackendUrl(String(data.url)),
      fileName: String(data.fileName || file.name),
    };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("L’envoi du fichier a expiré. Vérifiez votre connexion et réessayez.");
    }
    if (err instanceof TypeError) {
      throw new Error(
        "Impossible de joindre le serveur d’upload. Lancez le backend (`cd Site/backend && npm run dev`) ou configurez Firebase Storage."
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}
