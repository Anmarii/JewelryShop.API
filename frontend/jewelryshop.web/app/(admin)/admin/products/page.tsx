import Link from "next/link";

type ProductListItem = {
  id: string;
  name: string;
  slug: string;
  isActive?: boolean;
};

const mockProducts: ProductListItem[] = [
  { id: "11111111-1111-1111-1111-111111111111", name: "Bransoletka Ametyst", slug: "bransoletka-ametyst", isActive: true },
  { id: "22222222-2222-2222-2222-222222222222", name: "Kolczyki Srebro", slug: "kolczyki-srebro", isActive: false },
];

export default function AdminProductsPage() {
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>Products</h1>
        <Link href="/admin/products/new">+ New product</Link>
      </div>

      <p style={{ opacity: 0.8 }}>
        Na razie mock. Potem podmienimy na GET /api/products.
      </p>

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12 }}>
        <thead>
          <tr>
            <th style={{ textAlign: "left", borderBottom: "1px solid #e5e7eb", padding: 8 }}>Name</th>
            <th style={{ textAlign: "left", borderBottom: "1px solid #e5e7eb", padding: 8 }}>Slug</th>
            <th style={{ textAlign: "left", borderBottom: "1px solid #e5e7eb", padding: 8 }}>Active</th>
            <th style={{ textAlign: "left", borderBottom: "1px solid #e5e7eb", padding: 8 }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {mockProducts.map((p) => (
            <tr key={p.id}>
              <td style={{ borderBottom: "1px solid #f1f5f9", padding: 8 }}>{p.name}</td>
              <td style={{ borderBottom: "1px solid #f1f5f9", padding: 8 }}>{p.slug}</td>
              <td style={{ borderBottom: "1px solid #f1f5f9", padding: 8 }}>{p.isActive ? "Yes" : "No"}</td>
              <td style={{ borderBottom: "1px solid #f1f5f9", padding: 8 }}>
                <Link href={`/admin/products/${p.id}`}>Edit</Link>
                {" | "}
                <Link href={`/admin/products/${p.id}/variants`}>Variants</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
