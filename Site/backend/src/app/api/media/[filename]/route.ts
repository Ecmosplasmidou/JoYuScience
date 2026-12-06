import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCorsHeaders } from "../../../../lib/cors";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

const MIME_BY_EXT: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
  ".epub": "application/epub+zip",
  ".zip": "application/zip",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

export async function GET(
  req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  try {
    const { filename } = await context.params;
    const safeName = path.basename(decodeURIComponent(filename || ""));
    if (!safeName || safeName.includes("..")) {
      return NextResponse.json(
        { ok: false, error: "Nom de fichier invalide." },
        { status: 400, headers: corsHeaders }
      );
    }

    const fullPath = path.join(UPLOAD_DIR, safeName);
    const fileBuffer = await readFile(fullPath);
    const ext = path.extname(safeName).toLowerCase();
    const contentType = MIME_BY_EXT[ext] || "application/octet-stream";

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${safeName}"`,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Fichier introuvable." },
      { status: 404, headers: corsHeaders }
    );
  }
}
