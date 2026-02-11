import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProductCard } from "@/components/product/ProductCard";
import { getProducts } from "@/lib/api/products";

export default async function HomePage() {
  let products = [];

  try {
    products = await getProducts();
  } catch {
    products = [];
  }

  return (
    <div className="bg-slate-950">
      <section className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <span className="text-xs uppercase tracking-[0.3em] text-primary">Nowa kolekcja 2025</span>
          <h1 className="text-4xl font-semibold leading-tight text-white md:text-5xl">
            Subtelna biżuteria, która podkreśla Twoją historię.
          </h1>
          <p className="text-base text-slate-300">
            Odkryj ręcznie wykańczane kolekcje złota i srebra. Każdy projekt to połączenie klasyki i
            nowoczesnego minimalizmu.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button>Przeglądaj produkty</Button>
            <Button variant="outline">Umów konsultację</Button>
          </div>
        </div>
        <Card className="flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-xl font-semibold text-white">Premium doświadczenie</h2>
            <p className="mt-2 text-sm text-slate-300">
              Zamówienia realizujemy w 48h. Każdy klient otrzymuje personalizowane etui i certyfikat
              autentyczności.
            </p>
          </div>
          <div className="grid gap-3 text-xs text-slate-400">
            <div>✔ Darmowa wysyłka od 499 zł</div>
            <div>✔ Bezpieczne płatności i zwroty do 30 dni</div>
            <div>✔ Konsultacje stylisty online</div>
          </div>
        </Card>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-16">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-white">Polecane produkty</h2>
          <Link href="/products" className="text-sm text-primary hover:text-primary/80">
            Zobacz wszystkie →
          </Link>
        </div>
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.length > 0 ? (
            products.slice(0, 6).map((product) => <ProductCard key={product.id} product={product} />)
          ) : (
            <Card className="col-span-full text-sm text-slate-300">
              Dodaj produkty w panelu administracyjnym, aby pojawiły się tutaj.
            </Card>
          )}
        </div>
      </section>
    </div>
  );
}