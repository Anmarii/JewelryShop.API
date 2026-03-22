import Link from "next/link";
import CancelAction from "./CancelActions";

type Props = {
  searchParams?: Promise<{ orderId?: string; token?: string}>;
};

export default async function Page({ searchParams }: Props) {
  const params = await searchParams;
  const orderId = params?.orderId;
  const token = params?.token;

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
        <h1 className="text-4xl font-bold text-zinc-900">Płatność nie została zakończona</h1>
        <p className="mt-2 text-sm text-zinc-700">
          Nie pobraliśmy środków. Twoje zamówienie nadal czeka na opłacenie — możesz bezpiecznie wrócić do konta i ponowić płatność albo anulować zamówienie.
        </p>
      </div>

     <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-700 shadow-sm">
        <h2 className="text-base font-semibold text-zinc-900">Co możesz zrobić teraz?</h2>
        <ul className="mt-3 list-inside list-disc space-y-1">
          <li>wejść do szczegółów zamówienia i ponowić płatność,</li>
          <li>anulować zamówienie, jeśli rezygnujesz z zakupu,</li>
          <li>wrócić do koszyka i zmienić produkty.</li>
        </ul>

        <CancelAction orderId={orderId} token={token} />
      </div>
      {!orderId && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-700 shadow-sm">
          Brak identyfikatora zamówienia w adresie URL. Wróć do{" "}
          <Link href="/account/orders" className="underline hover:text-zinc-900">
            listy zamówień
          </Link>{" "}
          lub sprawdź link płatniczy.
        </div>
      )}
    </section>
  );
}