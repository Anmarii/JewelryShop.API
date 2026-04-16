import { BffApiError, bffFetch } from "@/lib/bff/fetch";

export type PaymentProvider = "Stripe" | "PayPal";

export type StartPaymentRequestDto = {
  orderId: string;
  provider: PaymentProvider;
};

export type StartPaymentResponseDto = {
  redirectUrl: string;
};

export class PaymentsApiError extends BffApiError {
  constructor(message: string, status: number, payload?: unknown) {
    super(message, status, payload);
    this.name = "PaymentsApiError";
  }
}

type PaymentsFetchInit = RequestInit & {
  errorFactory?: (message: string, status: number, payload?: unknown) => Error;
};

function paymentsFetch<T>(path: string, init: PaymentsFetchInit = {}): Promise<T> {
  return bffFetch<T>(path, {
    ...init,
    errorFactory: (message, status, payload) =>
      new PaymentsApiError(message, status, payload),
  });
}

export function startPayment(
  orderId: string,
  provider: PaymentProvider = "Stripe"
): Promise<StartPaymentResponseDto> {
  const trimmedOrderId = orderId.trim();

  if (!trimmedOrderId) {
    throw new PaymentsApiError("Brak orderId do rozpoczęcia płatności.", 400);
  }

  const payload: StartPaymentRequestDto = {
    orderId: trimmedOrderId,
    provider,
  };

  return paymentsFetch<StartPaymentResponseDto>("/api/payments/start", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}