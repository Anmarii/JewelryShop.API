import Link from "next/link";
 
import { Card } from "@/components/ui/card";

export default function AdminDashboardPage() {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white">Dashboard</h2>
        <p className="text-sm text-slate-300">Szybki podgląd najważniejszych sekcji.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <h3 className="text-base font-semibold text-white">Produkty</h3>
          <p className="mt-2 text-sm text-slate-300">Zarządzaj kolekcjami i stanami magazynowymi.</p>
          <Link href="/admin/products" className="mt-4 inline-block text-xs text-primary hover:text-primary/80">
            Przejdź →
          </Link>
        </Card>
        <Card>
          <h3 className="text-base font-semibold text-white">Zamówienia</h3>
          <p className="mt-2 text-sm text-slate-300">Sprawdź realizację i statusy wysyłek.</p>
          <Link href="/admin/orders" className="mt-4 inline-block text-xs text-primary hover:text-primary/80">
            Przejdź →
          </Link>
        </Card>
        <Card>
          <h3 className="text-base font-semibold text-white">Zwroty</h3>
          <p className="mt-2 text-sm text-slate-300">Obsłuż zgłoszenia RMA i statusy refundów.</p>
          <Link href="/admin/returns" className="mt-4 inline-block text-xs text-primary hover:text-primary/80">
            Przejdź →
          </Link>
        </Card>
        <Card>
          <h3 className="text-base font-semibold text-white">Analityka</h3>
          <p className="mt-2 text-sm text-slate-300">Wersja MVP: dane sprzedaży wkrótce.</p>
        </Card>
      </div>
    </section>
  );
}