import Link from "next/link";

import { Card } from "@/components/ui/card";

export default function AccountPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">Moje konto</h1>
        <p className="text-sm text-slate-300">Zarządzaj preferencjami i historią zakupów.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-base font-semibold text-white">Dane klienta</h2>
          <p className="mt-2 text-sm text-slate-300">Anna Kowalska • anna@domain.pl</p>
        </Card>
        <Card>
          <h2 className="text-base font-semibold text-white">Status lojalnościowy</h2>
          <p className="mt-2 text-sm text-slate-300">Złoty klient • 2 430 pkt</p>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Zamówienia</h2>
            <p className="text-sm text-slate-400">Podgląd ostatnich zakupów.</p>
          </div>
          <Link href="/account/orders" className="text-sm text-primary hover:text-primary/80">
            Zobacz wszystkie →
          </Link>
        </div>
      </Card>
    </section>
  );
}