"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { ApiError } from "@/lib/api/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getOrders } from "@/lib/api/orders";
import { clearAccessToken, logout } from "@/lib/api/auth";
import { deleteMeAccount, getMeProfile, updateMeProfile, type MeProfileDto } from "@/lib/api/me";

type AccountForm = {
  email: string;
  firstName: string;
  lastName: string;
  streetAndNumber: string;
  postalCode: string;
  city: string;
  country: string;
  birthDate: string;
  phone: string;
};

const initialForm: AccountForm = {
  email: "",
  firstName: "",
  lastName: "",
  streetAndNumber: "",
  postalCode: "",
  city: "",
  country: "PL",
  birthDate: "",
  phone: "",
};

function splitName(value: string) {
  const tokens = value.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return { firstName: "", lastName: "" };
  if (tokens.length === 1) return { firstName: "", lastName: tokens[0] };
  return { firstName: tokens.slice(0, -1).join(" "), lastName: tokens[tokens.length - 1] };
}

export default function AccountPage() {
  const router = useRouter();

  const [me, setMe] = useState<MeProfileDto | null>(null);
  const [ordersCount, setOrdersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [form, setForm] = useState<AccountForm>(initialForm);

  const loginHref = useMemo(() => "/account/login?redirect=/account", []);

  useEffect(() => {
    if (!loading && isAnonymous) {
      router.replace(loginHref);
    }
  }, [isAnonymous, loading, loginHref, router]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const profile = await getMeProfile();
        if (cancelled) return;

        const displayNameParts = splitName(profile.displayName ?? "");
        const addressNameParts = splitName(profile.defaultAddress?.fullName ?? "");

        setMe(profile);
        setIsAnonymous(false);
        setForm({
          email: profile.email ?? "",
          firstName: addressNameParts.firstName || displayNameParts.firstName,
          lastName: addressNameParts.lastName || displayNameParts.lastName,
          streetAndNumber: profile.defaultAddress?.line1 ?? "",
          postalCode: profile.defaultAddress?.postalCode ?? "",
          city: profile.defaultAddress?.city ?? "",
          country: profile.defaultAddress?.country ?? "PL",
          birthDate: "",
          phone: profile.phoneNumber ?? "",
        });

        const orders = await getOrders(1, 1);
        if (cancelled) return;
        setOrdersCount(orders.totalItems ?? 0);
      } catch (e: unknown) {
        if (cancelled) return;

        if (e instanceof ApiError && e.status === 401) {
          clearAccessToken();
          setIsAnonymous(true);
          setMe(null);
          setOrdersCount(0);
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
      router.replace("/account/login");
    } finally {
      setLoggingOut(false);
    }
  }

  async function onSaveProfile() {
    setSaving(true);
    setSaveMsg(null);

    const requiredMissing = !form.email.trim()
      || !form.lastName.trim()
      || !form.streetAndNumber.trim()
      || !form.postalCode.trim()
      || !form.city.trim()
      || !form.country.trim();

    if (requiredMissing) {
      setSaveMsg("Uzupełnij wszystkie pola obowiązkowe oznaczone gwiazdką.");
      setSaving(false);
      return;
    }

    try {
      const fullName = [form.firstName.trim(), form.lastName.trim()].filter(Boolean).join(" ");

      const updated = await updateMeProfile({
        displayName: fullName,
        email: form.email.trim(),
        phoneNumber: form.phone.trim() || null,
        defaultAddress: {
          fullName,
          line1: form.streetAndNumber.trim(),
          postalCode: form.postalCode.trim(),
          city: form.city.trim(),
          country: form.country.trim(),
          phone: form.phone.trim() || null,
        },
      });

      setMe(updated);
      setSaveMsg("Zapisano zmiany.");
    } catch (e: unknown) {
      setSaveMsg(e instanceof Error ? e.message : "Nie udało się zapisać zmian.");
    } finally {
      setSaving(false);
    }
  }


  async function onDeleteAccount() {
    if (deletingAccount) return;
    const confirmed = window.confirm("Czy na pewno chcesz usunąć konto? Tej operacji nie można cofnąć.");
    if (!confirmed) return;

    setDeletingAccount(true);
    setSaveMsg(null);

    try {
      await deleteMeAccount();
      clearAccessToken();
      router.replace("/account/login");
    } catch (e: unknown) {
      setSaveMsg(e instanceof Error ? e.message : "Nie udało się usunąć konta.");
      setDeletingAccount(false);
    }
  }

  if (loading) return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Ładowanie konta…</Card>;

  if (isAnonymous) {
    return <Card className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-600">Przekierowanie do logowania…</Card>;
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
          <p className="mt-1 text-2xl font-bold text-zinc-900">{ordersCount}</p>
          <p className="mt-2 text-sm font-medium text-lime-700">Zobacz wszystkie →</p>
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
        <h2 className="mb-4 text-2xl font-bold text-zinc-900">Moje dane</h2>
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 p-4">
            <p className="mb-3 text-xl text-zinc-800">E-mail</p>
            <label className="mb-2 block text-sm text-zinc-600">E-mail*</label>
            <Input value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          </div>

          <div className="rounded-2xl border border-zinc-200 p-4">
            <p className="mb-3 text-xl text-zinc-800">Dane osobowe i adres</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-zinc-600">Imię</label>
                <Input value={form.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} />
              </div>
              <div>
                <label className="mb-2 block text-sm text-zinc-600">Nazwisko*</label>
                <Input value={form.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm text-zinc-600">Ulica i nr domu*</label>
                <Input value={form.streetAndNumber} onChange={(e) => setForm((p) => ({ ...p, streetAndNumber: e.target.value }))} />
              </div>
              <div>
                <label className="mb-2 block text-sm text-zinc-600">Kod pocztowy*</label>
                <Input value={form.postalCode} onChange={(e) => setForm((p) => ({ ...p, postalCode: e.target.value }))} />
              </div>
              <div>
                <label className="mb-2 block text-sm text-zinc-600">Miasto*</label>
                <Input value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
              </div>
              <div>
                <label className="mb-2 block text-sm text-zinc-600">Państwo*</label>
                <Input value={form.country} onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))} />
              </div>
              <div>
                <label className="mb-2 block text-sm text-zinc-600">Data urodzenia</label>
                <Input type="date" value={form.birthDate} onChange={(e) => setForm((p) => ({ ...p, birthDate: e.target.value }))} />
              </div>
              <div>
                <label className="mb-2 block text-sm text-zinc-600">Telefon</label>
                <Input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              </div>
            </div>
            <p className="mt-3 text-sm text-zinc-500">* Pola obowiązkowe</p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <Button className="bg-lime-600 hover:bg-lime-700" onClick={onSaveProfile} disabled={saving}>{saving ? "Zapisywanie..." : "Zapisz zmiany"}</Button>
          {saveMsg && <p className="text-sm text-zinc-600">{saveMsg}</p>}
        </div>
      </Card>

      <Card className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl text-zinc-900">Twoje konto</h2>
        <Button variant="outline" className="mt-3" onClick={onDeleteAccount} disabled={deletingAccount}>
          {deletingAccount ? "Usuwanie konta..." : "Usuń konto"}
        </Button>
      </Card>
    </section>
  );
}