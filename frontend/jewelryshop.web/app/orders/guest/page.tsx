"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function GuestOrderAccessPage() {
  const router = useRouter();
  const [orderId, setOrderId] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);

  function goToOrder() {
    const id = orderId.trim();
    const t = token.trim();

    if (!id || !t) {
      setError("Wpisz ID zamówienia i token dostępu.");
      return;
    }

    setError(null);
    router.push(`/orders/${encodeURIComponent(id)}?token=${encodeURIComponent(t)}`);
  }

  return (
    <section className="mx-auto w-full max-w-2xl space-y-6 px-6 py-12">
      <div>
        <h1 className="text-3xl font-semibold text-white">Podgląd zamówienia gościnnego</h1>
        <p className="mt-2 text-sm text-slate-300">
          Po płatności otrzymujesz link do zamówienia z tokenem. Jeśli go skopiowałaś/eś, wklej dane poniżej.
        </p>
      </div>

      <div className="space-y-4 rounded-3xl border border-slate-800 bg-slate-900/60 p-6">
        <div>
          <label className="text-xs text-slate-400">ID zamówienia</label>
          <Input
            className="mt-2"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="np. 4f0a8e5b-..."
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">Token</label>
          <Input
            className="mt-2"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="np. A1B2C3D4..."
          />
        </div>

        {error && <p className="text-sm text-red-200">{error}</p>}

        <Button className="w-full" onClick={goToOrder}>
          Pokaż moje zamówienie
        </Button>

        <p className="text-xs text-slate-400">
          Nie masz tokena? Wejdź ponownie przez link z potwierdzenia płatności/maila.
        </p>
      </div>

      <Link href="/account" className="text-sm text-slate-300 underline hover:text-white">
        ← Wróć do konta
      </Link>
    </section>
  );
}