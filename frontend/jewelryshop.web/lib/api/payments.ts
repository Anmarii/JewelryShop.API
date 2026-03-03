import { apiFetch } from "@/lib/api/client";

export type PaymentProvider = "Stripe" | "PayPal";

export type StartPaymentResponse = {
  redirectUrl: string;
};

export async function startPayment(orderId: string, provider: PaymentProvider = "Stripe") {
  return apiFetch<StartPaymentResponse>("/api/payments/start", {
    method: "POST",
    body: JSON.stringify({ orderId, provider }),
  });
}