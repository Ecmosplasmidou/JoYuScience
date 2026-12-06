export const FULL_EMAIL_REGEX =
  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function isValidEmail(value: string): boolean {
  return FULL_EMAIL_REGEX.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

/** Filtre les caractères non pertinents pour un numéro de téléphone (Poka-Yoke) */
export function sanitizePhoneInput(value: string): string {
  return value.replace(/[^\d+\s().-]/g, "").slice(0, 22);
}

/** Formate un SIRET à 14 chiffres (ex: 123 456 789 00012) et bloque au-delà de 14 chiffres */
export function formatSiretInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 14);
  const parts = [
    digits.slice(0, 3),
    digits.slice(3, 6),
    digits.slice(6, 9),
    digits.slice(9, 14),
  ].filter(Boolean);
  return parts.join(" ");
}

export function isValidSiret(value: string): boolean {
  return value.replace(/\D/g, "").length === 14;
}

/** Empêche les chiffres dans un prénom / nom (Poka-Yoke) */
export function sanitizePersonNameInput(value: string): string {
  return value.replace(/[0-9]/g, "").slice(0, 80);
}

/** Sécurise les redirections internes pour éviter toute faille Open Redirect */
export function sanitizeInternalRedirect(
  raw: string | null | undefined,
  fallback = "/"
): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\r\n]/.test(trimmed)) return fallback;
  return trimmed;
}

/** Vérifie qu'une URL (lien externe, image ou fichier iBook) utilise un protocole sûr */
export function isSafeHref(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (
    /^data:(application\/(pdf|epub\+zip|zip|x-zip-compressed|octet-stream|msword|vnd\.openxmlformats-officedocument\.[a-zA-Z0-9.-]+)|video\/(mp4|webm)|text\/plain|image\/(png|jpeg|jpg|webp|gif));base64,/i.test(
      trimmed
    )
  ) {
    return true;
  }
  return false;
}
