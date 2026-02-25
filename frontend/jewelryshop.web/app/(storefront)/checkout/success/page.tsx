import Link from "next/link";

type Props = {
  searchParams?: { orderId?: string };
};

export default function CheckoutSuccessPage({ searchParams }: Props) {
  const orderId = searchParams?.orderId ?? "";

  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-amazon-hero shadow-card">
        <div className="pointer-events-none absolute inset-0 bg-leaf-pattern bg-repeat opacity-60 [background-size:240px_240px]" />
        <div className="pointer-events-none absolute inset-0 bg-rain-sheen opacity-45 animate-rain-drift" />

        <div className="relative p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Zamówienie utworzone
          </div>

          <h1 className="mt-4 text-3xl font-semibold text-foreground">Dziękujemy!</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Twoje zamówienie zostało utworzone. {orderId ? `ID zamówienia: ${orderId}` : ""}
          </p>

          <div className="mt-6 flex gap-3">
            <Link
              href="/products"
              className="rounded-xl border border-border bg-card px-4 py-2 text-sm text-foreground shadow-soft hover:opacity-95"
            >
              Wróć do produktów
            </Link>
            <Link
              href="/cart"
              className="rounded-xl bg-gold px-4 py-2 text-sm text-gold-foreground shadow-soft hover:opacity-95"
            >
              Zobacz koszyk
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}