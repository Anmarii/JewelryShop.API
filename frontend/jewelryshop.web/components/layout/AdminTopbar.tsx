"use client";

import Link from "next/link";
import { useState } from "react";

import { clearAccessToken, logout } from "@/lib/api/auth";
import { forgetCurrentCartCookie } from "@/lib/api/carts";
import { emitCartUpdated } from "@/lib/cart/events";
import { Button } from "@/components/ui/button";

export function AdminTopbar() {
  const [loggingOut, setLoggingOut] = useState(false);

  async function onLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    try {
      await logout();
      await forgetCurrentCartCookie().catch(()=> {});
      clearAccessToken();
      emitCartUpdated(0);
      window.location.replace("/account/login");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="flex items-center justify-between border-b border-slate-800 px-8 py-4">
      <div>
        <h1 className="text-xl font-semibold">Panel administracyjny</h1>
        <p className="text-sm text-slate-400">Zarządzaj kolekcjami, zamówieniami i klientami.</p>
      </div>
      

      <div className="flex items-center gap-3">
        <Link href="/admin/returns" className="text-sm text-primary hover:text-primary/80">
          Zwroty
        </Link>
        <Link href="/" className="text-sm text-primary hover:text-primary/80">
          Wróć do sklepu
        </Link>
        <Button variant="secondary" onClick={onLogout} disabled={loggingOut}>
          {loggingOut ? "Wylogowywanie..." : "Wyloguj"}
        </Button>
      </div>
    </div>
  );
}