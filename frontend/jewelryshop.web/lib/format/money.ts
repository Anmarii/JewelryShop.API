const formatter = new Intl.NumberFormat("pl-PL", {
  style: "currency",
  currency: "PLN",
});

export function formatMoney(value: number) {
  return formatter.format(value ?? 0);
}