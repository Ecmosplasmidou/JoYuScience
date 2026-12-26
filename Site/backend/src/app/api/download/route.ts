import { NextResponse } from "next/server";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { getCorsHeaders } from "../../../lib/cors";
import { findProductDownloadInfoInFirebase } from "../../../lib/orderEmailAction";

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

function getSafeDownloadHeaderName(raw: string): string {
  const base = path.basename(raw || "produit-joyu-science.pdf");
  return base.replace(/[\r\n"]/g, "").trim() || "produit-joyu-science.pdf";
}

function getContentType(fileName: string, fallback = "application/octet-stream"): string {
  const ext = path.extname(fileName).toLowerCase();
  return MIME_BY_EXT[ext] || fallback;
}

function sanitizeForMatch(raw: string): string {
  return path.basename(raw || "").replace(/[^a-zA-Z0-9._-]+/g, "_");
}

function buildAttachmentHeaders(
  corsHeaders: Record<string, string>,
  fileName: string,
  contentType: string
): Record<string, string> {
  const safeName = getSafeDownloadHeaderName(fileName);
  const encodedName = encodeURIComponent(safeName);
  return {
    ...corsHeaders,
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${safeName}"; filename*=UTF-8''${encodedName}`,
    "Cache-Control": "private, no-store",
  };
}

async function readLocalUpload(fileName: string): Promise<Buffer | null> {
  const safeName = path.basename(fileName);
  if (!safeName || safeName.includes("..")) return null;

  // 1. Correspondance directe dans uploads/
  try {
    return await readFile(path.join(UPLOAD_DIR, safeName));
  } catch {
    // Continuer la recherche par suffixe (ex: `${timestamp}-${cleanOriginal}`)
  }

  // 2. Correspondance par suffixe dans uploads/
  try {
    const entries = await readdir(UPLOAD_DIR);
    const cleanTarget = sanitizeForMatch(safeName).toLowerCase();
    const matched = entries.find((entry) => {
      const lower = entry.toLowerCase();
      return (
        lower === safeName.toLowerCase() ||
        lower === cleanTarget ||
        lower.endsWith(`-${cleanTarget}`) ||
        lower.endsWith(`-${safeName.toLowerCase()}`)
      );
    });
    if (matched) {
      return await readFile(path.join(UPLOAD_DIR, matched));
    }
  } catch {
    // Dossier uploads inexistant ou inaccessible
  }

  return null;
}

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

export async function GET(req: Request) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  try {
    const { searchParams } = new URL(req.url);
    const fileParam = searchParams.get("file")?.trim() || "";
    const orderParam = searchParams.get("order")?.trim() || "";

    if (!fileParam) {
      return NextResponse.json(
        { ok: false, error: "Paramètre 'file' manquant." },
        { status: 400, headers: corsHeaders }
      );
    }

    const safeRequestedName = path.basename(fileParam);
    if (!safeRequestedName || safeRequestedName.includes("..")) {
      return NextResponse.json(
        { ok: false, error: "Nom de fichier invalide." },
        { status: 400, headers: corsHeaders }
      );
    }

    // 1. Rechercher la ressource associée dans Firebase (downloadUrl / downloadFileName)
    const productInfo = await findProductDownloadInfoInFirebase({
      downloadFileName: safeRequestedName,
      orderId: orderParam || null,
    });

    const resolvedFileName =
      productInfo.downloadFileName || safeRequestedName;
    const downloadUrl = productInfo.downloadUrl;

    if (downloadUrl) {
      // 1a. Fichier hébergé via /api/media/<storedName>
      const mediaMatch = downloadUrl.match(/\/api\/media\/([^?#]+)/i);
      if (mediaMatch && mediaMatch[1]) {
        const storedName = decodeURIComponent(mediaMatch[1]);
        const localBuf = await readLocalUpload(storedName);
        if (localBuf) {
          return new NextResponse(new Uint8Array(localBuf), {
            status: 200,
            headers: buildAttachmentHeaders(
              corsHeaders,
              resolvedFileName,
              getContentType(resolvedFileName)
            ),
          });
        }
      }

      // 1b. Data URI (base64)
      if (downloadUrl.startsWith("data:")) {
        const commaIdx = downloadUrl.indexOf(",");
        if (commaIdx !== -1) {
          const header = downloadUrl.slice(0, commaIdx);
          const base64Data = downloadUrl.slice(commaIdx + 1);
          const mimeMatch = header.match(/data:([^;]+);base64/i);
          const mime = mimeMatch?.[1] || getContentType(resolvedFileName);
          const buf = Buffer.from(base64Data, "base64");
          return new NextResponse(new Uint8Array(buf), {
            status: 200,
            headers: buildAttachmentHeaders(corsHeaders, resolvedFileName, mime),
          });
        }
      }

      // 1c. URL distante (ex: Firebase Storage) -> proxy en téléchargement direct
      // Ne jamais rediriger ou proxifier vers localhost/127.0.0.1 en production
      const isLocalhostUrl =
        /^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?::\d+)?\//i.test(
          downloadUrl
        );
      if (/^https?:\/\//i.test(downloadUrl) && !isLocalhostUrl) {
        try {
          const upstream = await fetch(downloadUrl);
          if (upstream.ok) {
            const arrayBuf = await upstream.arrayBuffer();
            const contentType =
              upstream.headers.get("content-type") ||
              getContentType(resolvedFileName);
            return new NextResponse(arrayBuf, {
              status: 200,
              headers: buildAttachmentHeaders(
                corsHeaders,
                resolvedFileName,
                contentType
              ),
            });
          }
        } catch (fetchErr) {
          console.warn("[/api/download] Proxy distant échoué, redirection:", fetchErr);
          return NextResponse.redirect(downloadUrl, 302);
        }
      }
    }

    // 2. Fallback : lecture directe depuis le dossier `uploads/`
    const directBuf = await readLocalUpload(resolvedFileName);
    if (directBuf) {
      return new NextResponse(new Uint8Array(directBuf), {
        status: 200,
        headers: buildAttachmentHeaders(
          corsHeaders,
          resolvedFileName,
          getContentType(resolvedFileName)
        ),
      });
    }

    return NextResponse.json(
      { ok: false, error: "Produit téléchargeable introuvable." },
      { status: 404, headers: corsHeaders }
    );
  } catch (err: unknown) {
    console.error("[/api/download] Erreur serveur:", err);
    const message =
      err instanceof Error ? err.message : "Erreur lors du téléchargement.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
