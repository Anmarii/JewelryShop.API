export function normalizeOrderStatus(value: string | number): string {
  if (typeof value === "string") return value;

  const map: Record<number, string> = {
    0: "PendingPayment",
    1: "Paid",
    2: "Shipped",
    3: "Completed",
    4: "Cancelled",
    5: "PaymentHold",
    6: "ManualReview",
  };

  return map[value] ?? String(value);
}