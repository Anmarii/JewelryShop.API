"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { getMeProfile } from "@/lib/api/me";
import { ApiError } from "@/lib/api/client";

const accountLinks = [
  { href: "/account", label: "Panel konta" },
  { href: "/account/orders", label: "Moje zamówienia" },
  { href: "/account/returns", label: "Moje zwroty" },
  { href: "/account/tracking", label: "Śledzenie" },
  { href: "/cart", label: "Koszyk" },
];

export function AccountSidebar() {
  const pathname = usePathname();
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;

    getMeProfile()
      .then(() => {
        if (!cancelled) setIsLoggedIn(true);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) {
          setIsLoggedIn(false);
          return;
        }
        setIsLoggedIn(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const content = useMemo(() => {
    if (isLoggedIn === null) return <p className="text-sm text-zinc-500">Ładowanie panelu…</p>;

    if (!isLoggedIn) {
      return (
        <div className="space-y-3">
          <p className="text-sm text-zinc-600">Aby zobaczyć funkcje konta, zaloguj się.</p>
          <Link
            href="/account/login?redirect=/account"
            className="inline-flex rounded-lg bg-lime-600 px-4 py-2 text-sm font-medium text-white hover:bg-lime-700"
          >
            Zaloguj
          </Link>
        </div>
      );
    }

    return (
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
    );
  }, [isLoggedIn, pathname]);

  return (
    <aside className="sticky top-24 h-fit rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-base font-semibold text-zinc-900">Konto użytkownika</h2>
      {content}
    </aside>
  );
}