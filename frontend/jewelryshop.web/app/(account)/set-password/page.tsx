"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerFromOrder, saveAccessToken } from "@/lib/api/auth";

export default function SetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialEmail = searchParams.get("email")?.trim() ?? "";
  const orderId = searchParams.get("orderId")?.trim() ?? "";
  const token = searchParams.get("token")?.trim() ?? "";

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [confirmEmail, setConfirmEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    if (!orderId || !token || !email.trim()) {
      setError("Brak wymaganych danych linku. Otwórz link ponownie z wiadomości e-mail.");
      return;
    }

    if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      setError("Adresy e-mail nie są identyczne.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Hasła nie są identyczne.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const user = await registerFromOrder({
        email: email.trim().toLowerCase(),
        password,
        displayName: displayName.trim() || undefined,
        orderId,
        token,
      });

      saveAccessToken(user.accessToken);

      router.replace(`/account/orders/${orderId}`);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się ustawić hasła.");
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8">
      <h1 className="text-3xl font-semibold text-white">Ustaw hasło do konta</h1>
      <p className="mt-2 text-sm text-slate-300">
        Dokończ konfigurację konta po zakupie gościnnym i śledź zamówienie w strefie klienta.
      </p>

      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="text-xs text-slate-400">Email</label>
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="mt-2"
            required
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">Powtórz email</label>
          <Input
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            autoComplete="email"
            className="mt-2"
            required
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">Imię i nazwisko (opcjonalnie)</label>
          <Input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            autoComplete="name"
            className="mt-2"
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">Nowe hasło</label>
          <Input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            autoComplete="new-password"
            className="mt-2"
            required
          />
        </div>

        <div>
          <label className="text-xs text-slate-400">Powtórz hasło</label>
          <Input
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            type="password"
            autoComplete="new-password"
            className="mt-2"
            required
          />
        </div>

        {error && <p className="text-sm text-red-200">{error}</p>}

        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? "Zapisywanie..." : "Ustaw hasło i przejdź do konta"}
        </Button>
      </form>

      <p className="mt-6 text-xs text-slate-400">
        Masz już konto? <Link className="text-primary hover:text-primary/80" href="/account/login">Zaloguj się</Link>
      </p>
    </section>
  );
}