export type PayPalMode = "sandbox" | "live";

const SANDBOX_API = "https://api-m.sandbox.paypal.com";
const LIVE_API = "https://api-m.paypal.com";

let detectedApiBase: string | null = null;

function getConfiguredApiOrder(): string[] {
  const explicitMode = (process.env.PAYPAL_MODE || "").trim().toLowerCase();
  if (explicitMode === "live" || explicitMode === "production") {
    return [LIVE_API];
  }
  if (explicitMode === "sandbox") {
    return [SANDBOX_API, LIVE_API];
  }
  if (detectedApiBase) {
    return detectedApiBase === LIVE_API
      ? [LIVE_API, SANDBOX_API]
      : [SANDBOX_API, LIVE_API];
  }
  return [SANDBOX_API, LIVE_API];
}

function getPayPalCredentials(): { clientId: string; clientSecret: string } {
  const clientId = (process.env.PAYPAL_CLIENT_ID || "").trim();
  const clientSecret = (process.env.PAYPAL_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) {
    throw new Error(
      "Clés PayPal manquantes dans le backend (PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET)."
    );
  }
  return { clientId, clientSecret };
}

export async function getPayPalAccessToken(): Promise<{
  accessToken: string;
  apiBase: string;
}> {
  const { clientId, clientSecret } = getPayPalCredentials();
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64"
  );
  const candidates = getConfiguredApiOrder();

  let lastError = "Impossible de s’authentifier auprès de PayPal.";

  for (const apiBase of candidates) {
    const res = await fetch(`${apiBase}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });

    const data = (await res.json().catch(() => ({}))) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };

    if (res.ok && data.access_token) {
      detectedApiBase = apiBase;
      return { accessToken: data.access_token, apiBase };
    }

    lastError =
      data.error_description || data.error || `Erreur OAuth PayPal (${res.status})`;

    // Si invalid_client sur sandbox, on tente live (et inversement)
    if (data.error !== "invalid_client") {
      break;
    }
  }

  throw new Error(lastError);
}

export async function createPayPalOrder(params: {
  amount: number;
  currency?: string;
  description?: string;
  reference?: string;
}): Promise<{ orderId: string; status: string }> {
  const { accessToken, apiBase } = await getPayPalAccessToken();
  const value = params.amount.toFixed(2);
  const currency = (params.currency || "EUR").toUpperCase();
  const description = (params.description || "Commande JoYu Science").slice(
    0,
    127
  );

  const res = await fetch(`${apiBase}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: params.reference || undefined,
          description,
          amount: {
            currency_code: currency,
            value,
          },
        },
      ],
      application_context: {
        brand_name: "JoYu Science",
        locale: "fr-FR",
        shipping_preference: "NO_SHIPPING",
        user_action: "PAY_NOW",
      },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    message?: string;
    details?: Array<{ description?: string }>;
  };

  if (!res.ok || !data.id) {
    const detail = data.details?.[0]?.description || data.message;
    throw new Error(
      detail || `Impossible de créer la commande PayPal (${res.status}).`
    );
  }

  return { orderId: data.id, status: data.status || "CREATED" };
}

export async function capturePayPalOrder(orderId: string): Promise<{
  orderId: string;
  captureId: string;
  status: string;
  payerEmail?: string;
}> {
  const { accessToken, apiBase } = await getPayPalAccessToken();

  const res = await fetch(
    `${apiBase}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    status?: string;
    message?: string;
    details?: Array<{ description?: string }>;
    payer?: { email_address?: string };
    purchase_units?: Array<{
      payments?: {
        captures?: Array<{ id?: string; status?: string }>;
      };
    }>;
  };

  if (!res.ok) {
    const detail = data.details?.[0]?.description || data.message;
    throw new Error(
      detail || `Échec de la capture PayPal (${res.status}).`
    );
  }

  const capture = data.purchase_units?.[0]?.payments?.captures?.[0];
  const captureStatus = capture?.status || data.status || "";

  if (captureStatus !== "COMPLETED" && data.status !== "COMPLETED") {
    throw new Error(
      `Le paiement PayPal n’a pas été finalisé (statut : ${captureStatus || "inconnu"}).`
    );
  }

  return {
    orderId: data.id || orderId,
    captureId: capture?.id || data.id || orderId,
    status: "COMPLETED",
    payerEmail: data.payer?.email_address,
  };
}
