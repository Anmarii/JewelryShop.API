import { apiFetch } from "@/lib/api/client";

export type CheckoutOrderRequest = {
  customerEmail: string;
  customerName?: string | null;
};

export type OrderDetailsResponse = {
  id: string;
  status: string;
  currency: string;
  totalAmount: number;
  totalQuantity: number;
  createdAt: string;
  items: any[];
};

export async function checkoutOrder(req: CheckoutOrderRequest) {
  return apiFetch<OrderDetailsResponse>("/api/orders/checkout", {
    method: "POST",
    body: JSON.stringify(req),
  });
}