import { apiFetch } from "@/lib/api/client";

export type CreateStripeCheckoutSessionRequest = {
  orderId: string;
};

export type CreateStripeCheckoutSessionResponse = {
  url: string;
};

export async function createStripeCheckoutSession(orderId: string) {
  return apiFetch<CreateStripeCheckoutSessionResponse>("/api/payments/stripe/checkout-session", {
    method: "POST",
    body: JSON.stringify({ orderId } satisfies CreateStripeCheckoutSessionRequest),
  });
}
