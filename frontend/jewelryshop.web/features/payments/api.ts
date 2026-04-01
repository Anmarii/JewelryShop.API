export type PaymentProvider = "Stripe" | "PayPal";

export type StartPaymentResponseDto = {
  redirectUrl: string;
};

export class PaymentsApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "PaymentsApiError";
    this.status = status;
  }
}

async function paymentsFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new PaymentsApiError(payload?.message || "Błąd API", response.status);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function startPayment(orderId: string, provider: PaymentProvider = "Stripe") {
  return paymentsFetch<StartPaymentResponseDto>("/api/payments/start", {
    method: "POST",
    headers: {
      "Content-Type": "application/json", 
    },
    body: JSON.stringify({ orderId, provider }),
  });
}
