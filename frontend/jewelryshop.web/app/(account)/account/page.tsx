"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { ApiError } from "@/lib/api/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { getOrders, type MyOrderListItemDto } from "@/lib/api/orders";
import { clearAccessToken, logout } from "@/lib/api/auth";
import { getMeProfile, updateMeProfile, type MeProfileDto } from "@/lib/api/me";

type AccountForm = {
  displayName: string;
  email: string;
  phoneNumber: string;
  addressFullName: string;
  addressLine1: string;
  addressPostalCode: string;
  addressCity: string;
  addressCountry: string;
};

const initialForm: AccountForm = {
  displayName: "",
  email: "",
  phoneNumber: "",
  addressFullName: "",
  addressLine1: "",
  addressPostalCode: "",
  addressCity: "",
  addressCountry: "PL",
};

export default function AccountPage() {
  const router = useRouter();

  const [me, setMe] = useState<MeProfileDto | null>(null);
  const [recentOrders, setRecentOrders] = useState<MyOrderListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [form, setForm] = useState<AccountForm>(initialForm);

  const loginHref = useMemo(() => "/account/login?redirect=/account", []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const profile = await getMeProfile();
        if (cancelled) return;

        setMe(profile);
        setIsAnonymous(false);
        setForm({
          displayName: profile.displayName ?? "",
          email: profile.email ?? "",
          phoneNumber: profile.phoneNumber ?? "",
          addressFullName: profile.defaultAddress?.fullName ?? "",
          addressLine1: profile.defaultAddress?.line1 ?? "",
          addressPostalCode: profile.defaultAddress?.postalCode ?? "",
          addressCity: profile.defaultAddress?.city ?? "",
          addressCountry: profile.defaultAddress?.country ?? "PL",
        });

        const orders = await getOrders(1, 4);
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
  }, []);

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

  async function onSaveProfile() {
    setSaving(true);
    setSaveMsg(null);

    try {
      const hasAddress = [form.addressFullName, form.addressLine1, form.addressPostalCode, form.addressCity, form.addressCountry]
        .every((x) => x.trim().length > 0);

      const updated = await updateMeProfile({
        displayName: form.displayName.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim() || null,
        defaultAddress: hasAddress
          ? {
            fullName: form.addressFullName.trim(),
            line1: form.addressLine1.trim(),
            postalCode: form.addressPostalCode.trim(),
            city: form.addressCity.trim(),
            country: form.addressCountry.trim(),
          }
          : null,
      });

      setMe(updated);
      setSaveMsg("Zapisano zmiany.");
    } catch (e: unknown) {
      setSaveMsg(e instanceof Error ? e.message : "Nie udało się zapisać zmian.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie konta…</Card>;

  if (isAnonymous) {
    return (
      <Card className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-bold text-zinc-900">Moje konto</h1>
        <p className="max-w-xl text-zinc-600">Zaloguj się, aby zarządzać adresem, zamówieniami i zwrotami.</p>
        <div className="flex gap-3">
          <Button asChild className="bg-lime-600 hover:bg-lime-700"><Link href={loginHref}>Zaloguj się</Link></Button>
          <Button asChild variant="outline"><Link href="/account/register">Utwórz konto</Link></Button>
        </div>
      </Card>
    );
  }

  if (error) return <Card className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">{error}</Card>;

  return (
    <section className="space-y-6">
      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900">Witaj, {me?.displayName || "Kliencie"}</h1>
            <p className="mt-1 text-zinc-600">Panel konta i szybki dostęp do najważniejszych funkcji.</p>
          </div>
          <Button variant="outline" onClick={onLogout} disabled={loggingOut}>{loggingOut ? "Wylogowanie..." : "Wyloguj"}</Button>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/account/orders" className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-lime-500">
          <p className="text-sm text-zinc-500">Zamówienia</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900">{recentOrders.length}</p>
        </Link>
        <Link href="/account/returns" className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-lime-500">
          <p className="text-sm text-zinc-500">Zwroty</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900">Historia</p>
        </Link>
        <Link href="/cart" className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm hover:border-lime-500">
          <p className="text-sm text-zinc-500">Koszyk</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900">Przejdź →</p>
        </Link>
      </div>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-2xl font-bold text-zinc-900">Dane konta i adres</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input placeholder="Imię i nazwisko" value={form.displayName} onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))} />
          <Input placeholder="E-mail" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          <Input placeholder="Telefon" value={form.phoneNumber} onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))} />
          <Input placeholder="Imię i nazwisko (adres)" value={form.addressFullName} onChange={(e) => setForm((p) => ({ ...p, addressFullName: e.target.value }))} />
          <Input placeholder="Ulica i numer" value={form.addressLine1} onChange={(e) => setForm((p) => ({ ...p, addressLine1: e.target.value }))} />
          <Input placeholder="Kod pocztowy" value={form.addressPostalCode} onChange={(e) => setForm((p) => ({ ...p, addressPostalCode: e.target.value }))} />
          <Input placeholder="Miasto" value={form.addressCity} onChange={(e) => setForm((p) => ({ ...p, addressCity: e.target.value }))} />
          <Input placeholder="Kraj" value={form.addressCountry} onChange={(e) => setForm((p) => ({ ...p, addressCountry: e.target.value }))} />
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Button className="bg-lime-600 hover:bg-lime-700" onClick={onSaveProfile} disabled={saving}>{saving ? "Zapisywanie..." : "Zapisz zmiany"}</Button>
          {saveMsg && <p className="text-sm text-zinc-600">{saveMsg}</p>}
        </div>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-zinc-900">Ostatnie zamówienia</h2>
          <Link href="/account/orders" className="text-sm font-medium text-lime-700 hover:text-lime-800">Zobacz wszystkie →</Link>
        </div>

        {recentOrders.length === 0 ? (
          <p className="text-zinc-600">Brak zamówień.</p>
        ) : (
          <div className="space-y-3">
            {recentOrders.map((order) => (
              <div key={order.id} className="rounded-xl border border-zinc-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-zinc-900">{order.orderNumber}</p>
                  <p className="text-sm text-zinc-500">{formatDate(order.createdAt)}</p>
                  <p className="font-semibold text-zinc-900">{formatMoney(order.totalAmount)}</p>
                  <Link href={`/account/orders/${order.id}`} className="text-sm text-lime-700 hover:text-lime-800">Szczegóły</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}