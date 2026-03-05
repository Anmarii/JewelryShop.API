"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/format/money";
import { formatDate } from "@/lib/format/date";
import { getOrders, type MyOrderListItemDto } from "@/lib/api/orders";
import { clearAccessToken, getAuthMe, logout, type AuthUserDto } from "@/lib/api/auth";

export default function AccountPage() {
  const router = useRouter();

  const [me, setMe] = useState<AuthUserDto | null>(null);
  const [recentOrders, setRecentOrders] = useState<MyOrderListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const loginHref = useMemo(() => "/account/login?redirect=/account", []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const profile = await getAuthMe();
        if (cancelled) return;

        if (profile.role === "Admin") {
          router.replace("/admin");
          return;
        }

        setMe(profile);
        setIsAnonymous(false);

        const orders = await getOrders(1, 3);
        if (cancelled) return;

        setRecentOrders(orders.items ?? []);
      } catch (e: unknown) {
        if (cancelled) return;

        if (e instanceof ApiError && e.status === 401) {
          clearAccessToken();
          setIsAnonymous(true);
          setMe(null);
          setRecentOrders([]);
        } else {
          setError(e instanceof Error ? e.message : "Nie udało się pobrać danych konta.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function onLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    try {
      await logout();
      clearAccessToken();
      setIsAnonymous(true);
      setMe(null);
      setRecentOrders([]);
      router.replace("/account/login");
    } finally {
      setLoggingOut(false);
    }
  }

  if (loading) {
    return (
      <section className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-white">Moje konto</h1>
          <p className="text-sm text-slate-300">Ładowanie danych konta…</p>
        </div>
        <Card>
          <p className="text-sm text-slate-300">Proszę czekać…</p>
        </Card>
      </section>
    );
  }

  if (isAnonymous) {
    return (
      <section className="space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-white">Moje konto</h1>
          <p className="text-sm text-slate-300">Zaloguj się, aby zobaczyć zamówienia i dane konta.</p>
        </div>

        <Card>
          <h2 className="text-base font-semibold text-white">Masz już konto?</h2>
          <p className="mt-2 text-sm text-slate-300">Zaloguj się i sprawdzaj status zamówień w jednym miejscu.</p>

          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild>
              <Link href={loginHref}>Zaloguj się</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/account/register">Utwórz konto</Link>
            </Button>
          </div>

          <Link href="/orders/guest" className="mt-4 inline-block text-xs text-primary hover:text-primary/80">
            Mam zamówienie gościnne → przejdź do podsumowania
          </Link>
        </Card>
      </section>
    );
  }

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

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-white">Moje konto</h1>
          <p className="text-sm text-slate-300">Witaj ponownie, {me?.displayName || me?.email}.</p>
        </div>
        <Button variant="secondary" onClick={onLogout} disabled={loggingOut}>
          {loggingOut ? "Wylogowywanie..." : "Wyloguj"}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-base font-semibold text-white">Dane klienta</h2>
          <p className="mt-2 text-sm text-slate-300">{me?.displayName || "Klient"}</p>
          <p className="text-sm text-slate-400">{me?.email}</p>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-white">Skróty</h2>
          <div className="mt-3 space-y-2 text-sm">
            <Link href="/account/orders" className="block text-primary hover:text-primary/80">
              Twoje zamówienia →
            </Link>
            <Link href="/cart" className="block text-slate-300 hover:text-white">
              Twój koszyk →
            </Link>
            <Link href="/account/tracking" className="block text-slate-300 hover:text-white">
              Śledzenie przesyłki →
            </Link>
            <Link href="/account/returns" className="block text-slate-300 hover:text-white">
              Zwroty i reklamacje →
            </Link>
            <Link href="/orders/guest" className="block text-slate-300 hover:text-white">
              Zamówienie gościnne →
            </Link>
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">Ostatnie zamówienia</h2>
            <p className="text-sm text-slate-400">Podgląd trzech najnowszych zamówień.</p>
          </div>
          <Link href="/account/orders" className="text-sm text-primary hover:text-primary/80">
            Zobacz wszystkie →
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="text-sm text-slate-300">Nie masz jeszcze żadnych zamówień.</p>
        ) : (
          <div className="space-y-3">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col gap-2 rounded-xl border border-slate-800 px-4 py-3 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{order.id}</p>
                  <p className="text-xs text-slate-400">{formatDate(order.createdAt)}</p>
                </div>
                <p className="text-sm text-slate-300">{order.status}</p>
                <p className="text-sm font-semibold text-primary">{formatMoney(order.totalAmount)}</p>
                <Link href={`/account/orders/${order.id}`} className="text-xs text-slate-300 hover:text-white">
                  Szczegóły →
                </Link>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}