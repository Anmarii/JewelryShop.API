import { apiFetch } from "@/lib/api/client";

export type OrderSummary = {
  id: string;
  number: string;
  total: number;
  status: string;
  placedAt: string;
};

export async function getOrders() {
  return apiFetch<OrderSummary[]>("/api/orders");
}

export async function getOrderById(id: string) {
  return apiFetch<OrderSummary>(`/api/orders/${id}`);
}