import Link from "next/link";

import { Card } from "@/components/ui/card";

export default function ReturnsPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">Zwroty i reklamacje</h1>
        <p className="text-sm text-slate-300">
          W tym miejscu klient będzie mógł zgłosić zwrot i śledzić jego status.
        </p>
      </div>

      <Card>
        <p className="text-sm text-slate-300">
          Moduł zgłoszeń zwrotów jest przygotowany jako kolejny etap. Aktualnie klient ma już spójny punkt wejścia do
          tej sekcji z poziomu konta.
        </p>
        <Link href="/account" className="mt-4 inline-block text-sm text-primary hover:text-primary/80">
          Wróć do panelu konta →
        </Link>
      </Card>
    </section>
  );
}