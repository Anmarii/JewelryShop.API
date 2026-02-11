import { Card } from "@/components/ui/card";

export default function AdminOrderDetailsPage({ params }: { params: { id: string } }) {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-white">Zamówienie #{params.id}</h2>
        <p className="text-sm text-slate-300">Szczegóły zamówienia i dane klienta.</p>
      </div>

      <Card>
        <div className="grid gap-4 text-sm text-slate-300 md:grid-cols-2">
          <div>
            <div className="text-xs text-slate-400">Klient</div>
            <div>Anna Kowalska</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Status</div>
            <div>W realizacji</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Adres</div>
            <div>ul. Kwiatowa 12, Warszawa</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Łączna wartość</div>
            <div className="text-primary">1 249 zł</div>
          </div>
        </div>
      </Card>
    </section>
  );
}