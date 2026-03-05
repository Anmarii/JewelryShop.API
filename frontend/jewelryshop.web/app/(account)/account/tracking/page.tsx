import Link from "next/link";

import { Card } from "@/components/ui/card";

export default function TrackingPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">Śledzenie przesyłki</h1>
        <p className="text-sm text-slate-300">
          Tu znajdziesz status wysyłki po zmianie statusu zamówienia na „Shipped”.
        </p>
      </div>

      <Card>
        <p className="text-sm text-slate-300">
          Integracja z numerami listów przewozowych jest kolejnym krokiem. Na ten moment możesz sprawdzić status
          zamówienia na stronie szczegółów zamówienia.
        </p>
        <Link href="/account/orders" className="mt-4 inline-block text-sm text-primary hover:text-primary/80">
          Przejdź do zamówień →
        </Link>
      </Card>
    </section>
  );
}