import { ProductCard } from "@/components/product/ProductCard";
import { getProducts } from "@/lib/api/products";

export default async function ProductsPage() {
  let products = [];
  let hasError = false;

  try {
    products = await getProducts();
  } catch {
    hasError = true;
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold text-white">Produkty</h1>
        <p className="text-sm text-slate-300">
          Wybierz spośród starannie przygotowanych kolekcji, dopasowanych do codziennych i
          wyjątkowych okazji.
        </p>
      </div>

      {hasError ? (
        <div className="rounded-3xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-200">
          Nie udało się pobrać listy produktów. Sprawdź konfigurację API.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}