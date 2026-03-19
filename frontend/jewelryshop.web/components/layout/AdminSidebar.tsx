import Link from "next/link";

export function AdminSidebar() {
  return (
    <aside className="flex h-full flex-col gap-6 border-r border-slate-800 bg-slate-950/80 px-6 py-8">
      <div>
        <div className="text-lg font-semibold text-primary">JewelryShop Admin</div>
        <p className="text-xs text-slate-400">Panel zarządzania sklepem</p>
      </div>

      <nav className="flex flex-col gap-3 text-sm">
        <Link href="/admin" className="rounded-xl px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white">
          Dashboard
        </Link>
        <Link
          href="/admin/products"
          className="rounded-xl px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white"
        >
          Produkty
        </Link>
        <Link href="/admin/orders" className="rounded-xl px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white">
          Zamówienia
        </Link>
        <Link href="/admin/collections" className="rounded-xl px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white">
          Kolekcje
        </Link>
         <Link href="/admin/returns" className="rounded-xl px-3 py-2 text-slate-300 hover:bg-slate-900 hover:text-white">
          Zwroty
        </Link>
      </nav>

      <div className="mt-auto rounded-2xl border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-400">
        Status API: przygotuj <code className="text-slate-200">NEXT_PUBLIC_API_BASE_URL</code>
      </div>
    </aside>
  );
}