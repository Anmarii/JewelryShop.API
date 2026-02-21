import Link from "next/link";

import { Button } from "@/components/ui/button";

type SuccessPageProps = {
  searchParams?: {
    orderId?: string;
  };
};

export default function CheckoutSuccessPage({ searchParams }: SuccessPageProps) {
  const orderId = searchParams?.orderId;
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-6 py-20 text-center">
      <div className="rounded-full border border-primary/40 bg-primary/10 px-5 py-2 text-xs uppercase tracking-[0.3em] text-primary">
        Sukces
      </div>
      <h1 className="text-3xl font-semibold text-white">Dziękujemy za zamówienie!</h1>
      <p className="text-sm text-slate-300">
        Zamówienie zostało utworzone poprawnie. Potwierdzenie wyślemy mailowo po wdrożeniu integracji.
      </p>
      {orderId && (
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
          Numer zamówienia (ID): <span className="font-mono text-primary">{orderId}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {orderId ? (
          <Link href={`/account/orders/${orderId}`}>
            <Button>Zobacz szczegóły zamówienia</Button>
          </Link>
        ) : (
          <Link href="/account/orders">
            <Button>Przejdź do zamówień</Button>
          </Link>
        )}

        <Link href="/products" className="text-sm text-primary hover:text-primary/80">
          Kontynuuj zakupy
        </Link>
      </div>
    </section>
  );
}