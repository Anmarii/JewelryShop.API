import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function CheckoutSuccessPage() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-6 py-20 text-center">
      <div className="rounded-full border border-primary/40 bg-primary/10 px-5 py-2 text-xs uppercase tracking-[0.3em] text-primary">
        Sukces
      </div>
      <h1 className="text-3xl font-semibold text-white">Dziękujemy za zamówienie!</h1>
      <p className="text-sm text-slate-300">
        Potwierdzenie zostało wysłane na Twój adres e-mail. Status zamówienia sprawdzisz w panelu
        klienta.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button>Przejdź do konta</Button>
        <Link href="/products" className="text-sm text-primary hover:text-primary/80">
          Kontynuuj zakupy
        </Link>
      </div>
    </section>
  );
}