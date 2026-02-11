import Link from "next/link";

export function AdminTopbar() {
  return (
    <div className="flex items-center justify-between border-b border-slate-800 px-8 py-4">
      <div>
        <h1 className="text-xl font-semibold">Panel administracyjny</h1>
        <p className="text-sm text-slate-400">Zarządzaj kolekcjami, zamówieniami i klientami.</p>
      </div>
      <Link href="/" className="text-sm text-primary hover:text-primary/80">
        Wróć do sklepu
      </Link>
    </div>
  );
}