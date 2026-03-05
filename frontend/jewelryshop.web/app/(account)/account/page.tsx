"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type MeResponse = {
  email: string;
  displayName?: string | null;
};

async function getMe(): Promise<MeResponse> {
  return apiFetch<MeResponse>("/api/me", { method: "GET" });
}

export default function AccountPage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const res = await getMe();
        if (cancelled) return;
        setMe(res);
        setIsAnonymous(false);
      } catch (e: unknown) {
        if (cancelled) return;

        // apiFetch u Ciebie rzuca ApiError — łapiemy 401 jako "brak logowania"
        if (e instanceof ApiError && e.status === 401) {
          setIsAnonymous(true);
          setMe(null);
        } else {
          setError(e instanceof Error ? e.message : "Nie udało się pobrać danych konta.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <section className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-white">Moje konto</h1>
          <p className="text-sm text-slate-300">Ładowanie danych…</p>
        </div>
        <Card>
          <p className="text-sm text-slate-300">Proszę czekać…</p>
        </Card>
      </section>
    );
  }

  // ✅ Nie zalogowany → CTA: logowanie/rejestracja
  if (isAnonymous) {
    return (
      <section className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-white">Moje konto</h1>
          <p className="text-sm text-slate-300">
            Zaloguj się, aby zobaczyć swoje dane i historię zamówień.
          </p>
        </div>

        <Card>
          <h2 className="text-base font-semibold text-white">Masz już konto?</h2>
          <p className="mt-2 text-sm text-slate-300">Zaloguj się, aby mieć dostęp do zamówień.</p>

          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/account/login">Zaloguj się</Link>
            </Button>

            <Button asChild variant="secondary">
              <Link href="/account/register">Utwórz konto</Link>
            </Button>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Jeśli kupowałaś bez konta, po rejestracji możemy przypisać zamówienia do Twojego e-maila.
          </p>

          <Link href="/orders/guest" className="mt-3 inline-block text-xs text-primary hover:text-primary/80">
            Mam zamówienie gościnne → przejdź do podsumowania
          </Link>
        </Card>
      </section>
    );
  }

  // ✅ Błąd inny niż 401
  if (error) {
    return (
      <section className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-white">Moje konto</h1>
          <p className="text-sm text-slate-300">Wystąpił problem.</p>
        </div>

        <Card>
          <p className="text-sm text-red-200">{error}</p>
        </Card>
      </section>
    );
  }

  // ✅ Zalogowany
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">Moje konto</h1>
        <p className="text-sm text-slate-300">Zarządzaj preferencjami i historią zakupów.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-base font-semibold text-white">Dane klienta</h2>
          <p className="mt-2 text-sm text-slate-300">
            {me?.displayName ? `${me.displayName} • ` : ""}
            {me?.email}
          </p>
          <div className="mt-4">
            <Link href="/account/profile" className="text-sm text-primary hover:text-primary/80">
              Edytuj dane →
            </Link>
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-white">Status</h2>
          <p className="mt-2 text-sm text-slate-300">
            (opcjonalnie) Lojalność / rabaty / preferencje
          </p>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Zamówienia</h2>
            <p className="text-sm text-slate-400">Podgląd ostatnich zakupów.</p>
          </div>

          <Link href="/account/orders" className="text-sm text-primary hover:text-primary/80">
            Zobacz wszystkie →
          </Link>
        </div>
      </Card>
    </section>
  );
}