import Link from "next/link";

export default function AdminDashboardPage() {
  return (
    <>
      <h1>Admin dashboard</h1>
      <p>Start panelu administratora.</p>

      <ul>
        <li>
          <Link href="/admin/products">Zarządzaj produktami</Link>
        </li>
        <li>
          <Link href="/admin/orders">Zamówienia</Link>
        </li>
      </ul>
    </>
  );
}
