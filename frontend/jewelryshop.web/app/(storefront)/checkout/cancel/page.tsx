import Link from "next/link";

type Props = {
  searchParams?: Promise<{ orderId?: string; token?: string}>;
};

export default async function Page({ searchParams }: Props) {
  const params = await searchParams;
  const orderId = params?.orderId;
  const token = params?.token;
  const orderLink = orderId
    ? `/orders/${orderId}${token ? `?token=${encodeURIComponent(token)}` : ""}`
    : null;

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6 px-6 py-12">
      <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-6">
        <h1 className="text-3xl font-semibold text-white">Płatność nie została zakończona</h1>
        <p className="mt-2 text-sm text-slate-200">
          Nie pobraliśmy środków. Twoje zamówienie nadal czeka na opłacenie — możesz bezpiecznie wrócić do konta i ponowić płatność albo anulować zamówienie.
        </p>
      </div>

     <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
        <h2 className="text-base font-semibold text-white">Co możesz zrobić teraz?</h2>
        <ul className="mt-3 list-inside list-disc space-y-1">
          <li>wejść do szczegółów zamówienia i ponowić płatność,</li>
          <li>anulować zamówienie, jeśli rezygnujesz z zakupu,</li>
          <li>wrócić do koszyka i zmienić produkty.</li>
        </ul>

        <div className="mt-5 flex flex-wrap gap-4">
          {orderId && (
            <>
              <Link href={`/account/orders/${orderId}`} className="text-primary underline hover:text-primary/80">
                Otwórz zamówienie w koncie
              </Link>
              <Link href={orderLink ?? "/oredrs/guest"} className="text-slate-300 underline hover:text-white">
                Zobacz podgląd zamówienia
              </Link>
            </>
          )}
          <Link href="/account/orders" className="text-slate-300 underline hover:text-white">
            Lista zamówień
          </Link>
          <Link href="/cart" className="text-slate-300 underline hover:text-white">
            Wróć do koszyka
          </Link>
        </div>
      </div>
    </section>
  );
}