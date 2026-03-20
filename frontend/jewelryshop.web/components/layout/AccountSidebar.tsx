"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const accountLinks = [
  { href: "/account", label: "Panel klienta" },
  { href: "/account/orders", label: "Moje zamówienia" },
  { href: "/account/returns", label: "Moje zwroty" },
  { href: "/account/message", label: "Wiadomości" },
  { href: "/account/points", label: "Moje punkty" },
];

export function AccountSidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-24 h-fit rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <nav className="space-y-1">
        {accountLinks.map((item) => {
          const active = pathname === item.href || (item.href !== "/account" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "block rounded-lg px-3 py-2 text-sm transition",
                active
                  ? "bg-lime-100 font-semibold text-lime-800"
                  : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export default AccountSidebar;