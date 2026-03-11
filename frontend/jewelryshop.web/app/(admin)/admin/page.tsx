import Link from "next/link";
 
import { Card } from "@/components/ui/card";

const shortcuts = [
  {
    href: "/admin/orders",
    title: "Zamówienia",
    desc: "Obsługa statusów, płatności i wysyłek.",
  },
  {
    href: "/admin/returns",
    title: "Zwroty",
    desc: "RMA, decyzje i historia zwrotów.",
  },
  {
    href: "/admin/products",
    title: "Produkty",
    desc: "Katalog, warianty i stany magazynowe.",
  },
  {
    href: "/admin/products/new",
    title: "Nowy produkt",
    desc: "Szybkie dodanie nowej pozycji.",
  },
];

export default function AdminDashboardPage() {
  return (
    <section className="space-y-6">
       <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-3xl font-bold text-zinc-900">Panel administracyjny</h2>
        <p className="mt-2 text-zinc-600">Przejrzysty dostęp do zamówień, zwrotów i produktów.</p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {shortcuts.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-lime-500">
            <h3 className="text-xl font-semibold text-zinc-900">{item.title}</h3>
            <p className="mt-2 text-sm text-zinc-600">{item.desc}</p>
            <p className="mt-4 text-sm font-medium text-lime-700">Przejdź →</p>
          </Link>
         ))}
      </div>
    </section>
  );
}