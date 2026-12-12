const DEFAULT_ADMIN_ROUTE = "/gestion-joyu-7x9k4m";

function resolveAdminRoute(): string {
  const raw = (import.meta.env.VITE_ADMIN_ROUTE || DEFAULT_ADMIN_ROUTE).trim();
  if (!raw || raw === "/" || raw.toLowerCase() === "/admin") {
    return DEFAULT_ADMIN_ROUTE;
  }
  return raw.startsWith("/") ? raw : `/${raw}`;
}

export const ADMIN_ROUTE_PATH = resolveAdminRoute();
