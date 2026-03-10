"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/format/money";
import { formatDate } from "@/lib/format/date";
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
      setSaveMsg("Zapisano zmiany konta.");
    } catch (e: unknown) {
      setSaveMsg(e instanceof Error ? e.message : "Nie udało się zapisać zmian.");
    } finally {
      setSaving(false);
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

        </Card>
      </section>
    );
  }

  if (error) {
    return (
      <section className="space-y-6">
        <h1 className="text-3xl font-semibold text-white">Moje konto</h1>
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
          
          <h1 className="text-3xl font-semibold text-white">Panel konta</h1>
          <p className="text-sm text-slate-300">Witaj, {me?.displayName || me?.email}. Tutaj zarządzasz danymi i zamówieniami.</p>
        </div>
        <Button variant="secondary" onClick={onLogout} disabled={loggingOut}>
          {loggingOut ? "Wylogowywanie..." : "Wyloguj"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold text-white">Dane konta</h2>
           <div className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Imię i nazwisko" value={form.displayName} onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))} />
            <Input placeholder="Telefon" value={form.phoneNumber} onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))} />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Imię i nazwisko" value={form.displayName} onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))} />
            <Input placeholder="Telefon" value={form.phoneNumber} onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))} />
          </div>
       
          <Input placeholder="E-mail" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />

          <h3 className="pt-2 text-sm font-semibold uppercase tracking-wide text-slate-300">Domyślny adres</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <Input placeholder="Odbiorca" value={form.addressFullName} onChange={(e) => setForm((p) => ({ ...p, addressFullName: e.target.value }))} />
            <Input placeholder="Kraj" value={form.addressCountry} onChange={(e) => setForm((p) => ({ ...p, addressCountry: e.target.value }))} />
            <Input placeholder="Ulica i numer" value={form.addressLine1} onChange={(e) => setForm((p) => ({ ...p, addressLine1: e.target.value }))} className="md:col-span-2" />
            <Input placeholder="Kod pocztowy" value={form.addressPostalCode} onChange={(e) => setForm((p) => ({ ...p, addressPostalCode: e.target.value }))} />
            <Input placeholder="Miasto" value={form.addressCity} onChange={(e) => setForm((p) => ({ ...p, addressCity: e.target.value }))} />
          </div>
          
          {saveMsg && <p className="text-sm text-slate-300">{saveMsg}</p>}

          <div className="flex flex-wrap gap-3">
            <Button onClick={onSaveProfile} disabled={saving}>{saving ? "Zapisywanie..." : "Zapisz dane"}</Button>
            <Button asChild variant="secondary"><Link href="/account/orders">Przejdź do zamówień</Link></Button>
            <Button asChild variant="outline"><Link href="/account/returns">Przejdź do zwrotów</Link></Button>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="text-base font-semibold text-white">Skróty</h2>
            <div className="mt-3 space-y-2 text-sm">
              <Link href="/account/orders" className="block text-primary hover:text-primary/80">Twoje zamówienia →</Link>
              <Link href="/account/returns" className="block text-primary hover:text-primary/80">Zwroty i reklamacje →</Link>
              <Link href="/cart" className="block text-slate-300 hover:text-white">Twój koszyk →</Link>
              <Link href="/products" className="block text-slate-300 hover:text-white">Produkty →</Link>
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-semibold text-white">Ostatnie zamówienia</h2>
            {recentOrders.length === 0 ? (
              <p className="mt-3 text-sm text-slate-300">Brak zamówień.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {recentOrders.map((order) => (
                  <div key={order.id} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-3">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-white">{order.orderNumber}</span>
                      <span className="text-slate-300">{formatMoney(order.totalAmount)}</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-400">{formatDate(order.createdAt)} · {order.paymentStatus}</div>
                    <Link href={`/account/orders/${order.id}`} className="mt-2 inline-block text-xs text-primary hover:text-primary/80">Szczegóły →</Link>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </section>
  );
}