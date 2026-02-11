import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function CheckoutPage() {
  return (
    <section className="mx-auto w-full max-w-4xl px-6 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold text-white">Finalizacja zamówienia</h1>
        <p className="text-sm text-slate-300">
          Uzupełnij dane kontaktowe i wybierz metodę dostawy, aby zakończyć zakup.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5 rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
          <div>
            <label className="text-xs text-slate-400">Imię i nazwisko</label>
            <Input placeholder="Anna Kowalska" className="mt-2" />
          </div>
          <div>
            <label className="text-xs text-slate-400">Email</label>
            <Input placeholder="anna@domain.pl" className="mt-2" />
          </div>
          <div>
            <label className="text-xs text-slate-400">Adres dostawy</label>
            <Input placeholder="ul. Kwiatowa 12, Warszawa" className="mt-2" />
          </div>
          <div className="flex gap-3">
            <Input placeholder="Kod pocztowy" />
            <Input placeholder="Miasto" />
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300">
            <h2 className="text-base font-semibold text-white">Metoda płatności</h2>
            <p className="mt-3 text-xs text-slate-400">
              Wersja MVP: podłącz integrację płatności w następnym kroku.
            </p>
          </div>
          <Button className="w-full">Zamów i zapłać</Button>
          <Link href="/cart" className="text-xs text-slate-400 hover:text-white">
            ← Wróć do koszyka
          </Link>
        </div>
      </div>
    </section>
  );
}