const DEFAULT_ALLOWED_METHODS = "GET, POST, OPTIONS";
const DEFAULT_ALLOWED_HEADERS = "Content-Type, Authorization";

export function getCorsHeaders(origin: string | null): Record<string, string> {
  const rawAllowed = (process.env.ALLOWED_ORIGIN || "*").trim();

  let resolvedOrigin = "*";
  if (rawAllowed === "*") {
    resolvedOrigin = origin || "*";
  } else {
    const allowedList = rawAllowed
      .split(",")
      .map((entry) => entry.trim().replace(/\/+$/, ""))
      .filter(Boolean);

    const normalizedOrigin = origin ? origin.trim().replace(/\/+$/, "") : "";
    if (normalizedOrigin && allowedList.includes(normalizedOrigin)) {
      resolvedOrigin = normalizedOrigin;
    } else if (allowedList.length > 0) {
      resolvedOrigin = allowedList[0];
    }
  }

  return {
    "Access-Control-Allow-Origin": resolvedOrigin,
    "Access-Control-Allow-Methods": DEFAULT_ALLOWED_METHODS,
    "Access-Control-Allow-Headers": DEFAULT_ALLOWED_HEADERS,
    Vary: "Origin",
  };
}
