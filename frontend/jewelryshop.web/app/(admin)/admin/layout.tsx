import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", minHeight: "100vh" }}>
      <aside style={{ borderRight: "1px solid #e5e7eb", padding: 16 }}>
        <div style={{ fontWeight: 800, marginBottom: 16 }}>JewelryShop Admin</div>

        <nav style={{ display: "grid", gap: 10 }}>
          <Link href="/admin">Dashboard</Link>
          <Link href="/admin/products">Products</Link>
          <Link href="/admin/orders">Orders</Link>
        </nav>

        <div style={{ marginTop: 24, fontSize: 12, opacity: 0.7 }}>
          Minimal admin layout (bez Tailwind/shadcn).
        </div>
      </aside>

      <main style={{ padding: 24 }}>{children}</main>
    </div>
  );
}
