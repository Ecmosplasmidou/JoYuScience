import { NextResponse } from "next/server";
import { getCorsHeaders } from "../../../lib/cors";

export async function OPTIONS(req: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(req.headers.get("origin")),
  });
}

export async function GET(req: Request) {
  const origin = req.headers.get("origin");
  return NextResponse.json(
    {
      ok: true,
      service: "joyu-science-backend",
      timestamp: new Date().toISOString(),
      services: {
        resend: Boolean((process.env.RESEND_API_KEY || "").trim()),
        stripe: Boolean((process.env.STRIPE_SECRET_KEY || "").trim()),
        firebaseAdmin: Boolean(
          process.env.FIREBASE_PROJECT_ID &&
            process.env.FIREBASE_CLIENT_EMAIL &&
            process.env.FIREBASE_PRIVATE_KEY
        ),
      },
    },
    { status: 200, headers: getCorsHeaders(origin) }
  );
}
