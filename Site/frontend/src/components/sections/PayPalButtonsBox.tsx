import { useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { postApiJson } from "../../lib/api";

declare global {
  interface Window {
    paypal?: {
      Buttons: (options: {
        style?: {
          layout?: "vertical" | "horizontal";
          color?: "gold" | "blue" | "silver" | "white" | "black";
          shape?: "rect" | "pill";
          label?: "paypal" | "checkout" | "buynow" | "pay";
          height?: number;
        };
        createOrder: (
          data: unknown,
          actions: {
            order: {
              create: (orderData: Record<string, unknown>) => Promise<string>;
            };
          }
        ) => Promise<string>;
        onApprove: (
          data: { orderID: string },
          actions: {
            order: {
              capture: () => Promise<{
                id?: string;
                status?: string;
                payer?: { email_address?: string };
                purchase_units?: Array<{
                  payments?: {
                    captures?: Array<{ id?: string; status?: string }>;
                  };
                }>;
              }>;
            };
          }
        ) => Promise<void>;
        onCancel?: () => void;
        onError?: (err: unknown) => void;
      }) => {
        isEligible: () => boolean;
        render: (container: HTMLElement) => Promise<void>;
        close?: () => Promise<void>;
      };
    };
  }
}

export interface PayPalCaptureResult {
  orderId: string;
  captureId: string;
  payerEmail?: string | null;
}

interface PayPalButtonsBoxProps {
  clientId: string;
  amount: number;
  description: string;
  disabled?: boolean;
  validateBeforeCreate: () => string | null;
  onProcessingChange?: (processing: boolean) => void;
  onSuccess: (result: PayPalCaptureResult) => Promise<void>;
  onError: (message: string) => void;
}

let paypalSdkLoadPromise: Promise<void> | null = null;
let loadedClientId: string | null = null;

function loadPayPalSdk(clientId: string): Promise<void> {
  if (window.paypal && loadedClientId === clientId) {
    return Promise.resolve();
  }
  if (paypalSdkLoadPromise && loadedClientId === clientId) {
    return paypalSdkLoadPromise;
  }

  loadedClientId = clientId;
  paypalSdkLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-paypal-sdk="true"]'
    );
    if (existing) {
      existing.remove();
    }

    const script = document.createElement("script");
    script.dataset.paypalSdk = "true";
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
      clientId
    )}&currency=EUR&intent=capture&locale=fr_FR&enable-funding=paylater&disable-funding=card`;
    script.async = true;
    script.onload = () => {
      if (window.paypal) {
        resolve();
      } else {
        reject(new Error("Le SDK PayPal n’a pas pu s’initialiser."));
      }
    };
    script.onerror = () => {
      paypalSdkLoadPromise = null;
      reject(
        new Error(
          "Impossible de charger PayPal (vérifiez votre connexion ou un éventuel bloqueur de scripts)."
        )
      );
    };
    document.head.appendChild(script);
  });

  return paypalSdkLoadPromise;
}

export function PayPalButtonsBox({
  clientId,
  amount,
  description,
  disabled = false,
  validateBeforeCreate,
  onProcessingChange,
  onSuccess,
  onError,
}: PayPalButtonsBoxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkError, setSdkError] = useState<string | null>(null);

  // Refs pour éviter de recréer les boutons PayPal à chaque frappe d'e-mail ou changement d'upsell
  const latestPropsRef = useRef({
    amount,
    description,
    validateBeforeCreate,
    onProcessingChange,
    onSuccess,
    onError,
  });
  latestPropsRef.current = {
    amount,
    description,
    validateBeforeCreate,
    onProcessingChange,
    onSuccess,
    onError,
  };

  useEffect(() => {
    if (!clientId) {
      setSdkError("Clé publique PayPal (VITE_PAYPAL_CLIENT_ID) manquante.");
      return;
    }

    let cancelled = false;
    setSdkError(null);

    loadPayPalSdk(clientId)
      .then(() => {
        if (!cancelled) setSdkReady(true);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSdkError(
            err instanceof Error
              ? err.message
              : "Impossible de charger le module PayPal."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clientId]);

  useEffect(() => {
    if (!sdkReady || !containerRef.current || !window.paypal || disabled) return;

    const container = containerRef.current;
    container.innerHTML = "";
    let usedServerOrder = false;

    const buttons = window.paypal.Buttons({
      style: {
        layout: "vertical",
        color: "gold",
        shape: "pill",
        label: "paypal",
        height: 48,
      },
      createOrder: async (_data, actions) => {
        const {
          amount: currentAmount,
          description: currentDesc,
          validateBeforeCreate: validate,
          onError: reportError,
        } = latestPropsRef.current;

        const validationError = validate();
        if (validationError) {
          reportError(validationError);
          throw new Error(validationError);
        }

        // 1. Tentative côté backend sécurisé (/api/paypal/create-order)
        try {
          const data = await postApiJson<{ ok: true; orderId: string }>(
            "/api/paypal/create-order",
            {
              amount: currentAmount,
              currency: "EUR",
              description: currentDesc,
            },
            10000
          );

          if (data.orderId) {
            usedServerOrder = true;
            return data.orderId;
          }
        } catch (backendErr) {
          console.warn(
            "[PayPalButtonsBox] Backend /api/paypal/create-order indisponible, bascule SDK PayPal direct:",
            backendErr
          );
        }

        // 2. Repli officiel via le SDK PayPal (utile en test local ou avant redéploiement Render)
        usedServerOrder = false;
        return actions.order.create({
          intent: "CAPTURE",
          purchase_units: [
            {
              description: (currentDesc || "Commande JoYu Science").slice(0, 127),
              amount: {
                currency_code: "EUR",
                value: currentAmount.toFixed(2),
              },
            },
          ],
          application_context: {
            brand_name: "JoYu Science",
            shipping_preference: "NO_SHIPPING",
            user_action: "PAY_NOW",
          },
        });
      },
      onApprove: async (data, actions) => {
        const {
          onProcessingChange: setProcessing,
          onSuccess: handleSuccess,
          onError: reportError,
        } = latestPropsRef.current;

        setProcessing?.(true);
        try {
          if (usedServerOrder) {
            const capture = await postApiJson<{
              ok: true;
              orderId: string;
              captureId: string;
              payerEmail?: string | null;
            }>("/api/paypal/capture-order", {
              orderId: data.orderID,
            });

            await handleSuccess({
              orderId: capture.orderId,
              captureId: capture.captureId,
              payerEmail: capture.payerEmail,
            });
          } else {
            const details = await actions.order.capture();
            const cap = details.purchase_units?.[0]?.payments?.captures?.[0];
            const status = cap?.status || details.status || "";
            if (status !== "COMPLETED" && details.status !== "COMPLETED") {
              throw new Error(
                "Le paiement PayPal n’a pas été finalisé. Aucun débit définitif n’a été validé."
              );
            }

            await handleSuccess({
              orderId: details.id || data.orderID,
              captureId: cap?.id || details.id || data.orderID,
              payerEmail: details.payer?.email_address || null,
            });
          }
        } catch (err: unknown) {
          const msg =
            err instanceof Error
              ? err.message
              : "Le paiement PayPal n’a pas pu être validé.";
          reportError(msg);
        } finally {
          setProcessing?.(false);
        }
      },
      onCancel: () => {
        latestPropsRef.current.onProcessingChange?.(false);
      },
      onError: (err) => {
        latestPropsRef.current.onProcessingChange?.(false);
        const message =
          err instanceof Error && err.message
            ? err.message
            : "Une erreur PayPal est survenue. Aucun débit définitif n’a été validé.";
        latestPropsRef.current.onError(message);
      },
    });

    if (buttons.isEligible()) {
      buttons.render(container).catch((err) => {
        console.error("[PayPalButtonsBox] Erreur de rendu:", err);
      });
    }

    return () => {
      try {
        buttons.close?.();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [sdkReady, disabled]);

  return (
    <div className="bg-[#f4f7fc] border border-[#c8d8f0] rounded-2xl p-5 mb-7 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="font-bold text-[#003087] text-base">
          PayPal — Paiement comptant ou en 4x sans frais
        </span>
        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-[#c8d8f0] text-[#003087]">
          Sécurisé • {amount.toFixed(2).replace(".", ",")} € TTC
        </span>
      </div>

      {sdkError ? (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {sdkError}
        </div>
      ) : !sdkReady ? (
        <div className="py-6 text-center text-sm text-[#5b6963]">
          Chargement des boutons PayPal sécurisés…
        </div>
      ) : (
        <div
          ref={containerRef}
          className={disabled ? "opacity-50 pointer-events-none" : ""}
        />
      )}

      <p className="text-xs text-[#5b6963] flex items-center gap-1.5">
        <Lock className="w-3.5 h-3.5 text-[#003087] shrink-0" />
        <span>
          Règlement traité directement par PayPal (comptant ou paiement en 4x
          selon éligibilité). Aucune donnée bancaire n’est stockée sur JoYu
          Science.
        </span>
      </p>
    </div>
  );
}
