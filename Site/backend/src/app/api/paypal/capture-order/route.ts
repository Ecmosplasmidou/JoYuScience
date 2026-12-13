import { NextResponse } from "next/server";
import { getCorsHeaders } from "../../../../lib/cors";
import { capturePayPalOrder } from "../../../../lib/paypal";

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  try {
    const body = await req.json().catch(() => null);
    const orderId =
      body && typeof body.orderId === "string" ? body.orderId.trim() : "";

    if (!orderId) {
      return NextResponse.json(
        { ok: false, error: "Identifiant de commande PayPal manquant." },
        { status: 400, headers: corsHeaders }
      );
    }

    const result = await capturePayPalOrder(orderId);

    return NextResponse.json(
      {
        ok: true,
        orderId: result.orderId,
        captureId: result.captureId,
        status: result.status,
        payerEmail: result.payerEmail || null,
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (err: unknown) {
    console.error("[/api/paypal/capture-order] Erreur:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Erreur lors de la validation du paiement PayPal.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
