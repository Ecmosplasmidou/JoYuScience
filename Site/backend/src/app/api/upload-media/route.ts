import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getCorsHeaders } from "../../../lib/cors";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 Mo

const ALLOWED_EXTENSIONS = new Set([
  ".mp4",
  ".webm",
  ".pdf",
  ".epub",
  ".zip",
  ".doc",
  ".docx",
]);

function sanitizeFileName(raw: string): string {
  const base = path.basename(raw || "fichier");
  return base.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120);
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

function resolvePublicOrigin(req: Request): string {
  const envUrl =
    process.env.BACKEND_PUBLIC_URL?.trim() ||
    process.env.RENDER_EXTERNAL_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }

  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto =
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  if (forwardedHost && !/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(forwardedHost)) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  const requestOrigin = new URL(req.url).origin;
  if (
    process.env.NODE_ENV === "production" &&
    /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(requestOrigin)
  ) {
    return "https://joyuscience.onrender.com";
  }

  return requestOrigin;
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Aucun fichier reçu dans la requête." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { ok: false, error: "Le fichier sélectionné est vide." },
        { status: 400, headers: corsHeaders }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          error: "Le fichier dépasse la taille maximale autorisée (100 Mo).",
        },
        { status: 413, headers: corsHeaders }
      );
    }

    const cleanOriginal = sanitizeFileName(file.name);
    const ext = path.extname(cleanOriginal).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        {
          ok: false,
          error: `Format non autorisé (${ext || "inconnu"}). Formats acceptés : MP4, PDF, ePub, ZIP, DOC/DOCX.`,
        },
        { status: 400, headers: corsHeaders }
      );
    }

    await mkdir(UPLOAD_DIR, { recursive: true });
    const storedName = `${Date.now()}-${cleanOriginal}`;
    const fullPath = path.join(UPLOAD_DIR, storedName);

    const arrayBuffer = await file.arrayBuffer();
    await writeFile(fullPath, Buffer.from(arrayBuffer));

    const publicOrigin = resolvePublicOrigin(req);
    const publicPath = `/api/media/${encodeURIComponent(storedName)}`;
    const absoluteUrl = `${publicOrigin}${publicPath}`;

    return NextResponse.json(
      {
        ok: true,
        url: absoluteUrl,
        path: publicPath,
        fileName: file.name,
        storedName,
        size: file.size,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (err: unknown) {
    console.error("[/api/upload-media] Erreur:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Impossible d’enregistrer le fichier sur le serveur.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
