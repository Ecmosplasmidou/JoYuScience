export function getApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_URL || "http://localhost:3000").trim();
  const withoutTrailingSlash = raw.replace(/\/+$/, "");

  // En développement local, si l'API pointe vers localhost:3000, utiliser le proxy Vite (/api)
  // pour éviter tout blocage CORS navigateur (Firefox/Chrome)
  if (
    import.meta.env.DEV &&
    /^https?:\/\/(localhost|127\.0\.0\.1):3000$/i.test(withoutTrailingSlash)
  ) {
    return "";
  }

  if (/^https?:\/\//i.test(withoutTrailingSlash)) {
    return withoutTrailingSlash;
  }

  const isLocal =
    withoutTrailingSlash.startsWith("localhost") ||
    withoutTrailingSlash.startsWith("127.0.0.1");

  return `${isLocal ? "http" : "https"}://${withoutTrailingSlash}`;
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
      url: String(data.url),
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
