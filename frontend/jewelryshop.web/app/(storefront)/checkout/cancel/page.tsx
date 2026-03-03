import Link from "next/link";

export default function Page({ searchParams }: { searchParams?: { orderId?: string } }) {
  const orderId = searchParams?.orderId;

  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-12 space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
        <h1 className="text-3xl font-semibold text-white">Płatność przerwana</h1>
        <p className="mt-2 text-sm text-slate-300">Nie pobraliśmy środków. Możesz spróbować ponownie.</p>
      </div>

      <div className="flex gap-4 text-sm">
        <Link href="/checkout" className="text-slate-300 hover:text-white underline">
          Wróć do checkout
        </Link>
        <Link href="/cart" className="text-slate-300 hover:text-white underline">
          Wróć do koszyka
        </Link>
        {orderId && (
          <Link href={`/orders/${orderId}`} className="text-slate-300 hover:text-white underline">
            Zobacz zamówienie
          </Link>
        )}
      </div>
    </section>
  );
}