"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { register, saveAccessToken, type UserRole } from "@/lib/api/auth";

function getDefaultHomeByRole(role: UserRole) {
  return role === "Admin" ? "/admin" : "/account";
}

export default function RegisterPage() {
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

  const loginHref = useMemo(() => {
    const qs = new URLSearchParams();
    if (email.trim()) qs.set("email", email.trim());
    if (orderId) qs.set("redirect", `/orders/${orderId}${token ? `?token=${encodeURIComponent(token)}` : ""}`);
    const suffix = qs.toString();
    return `/account/login${suffix ? `?${suffix}` : ""}`;
  }, [email, orderId, token]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setSubmitting(true);

    if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      setError("Adresy e-mail nie są identyczne.");
      setSubmitting(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Hasła nie są identyczne.");
      setSubmitting(false);
      return;
    }

    try {
      const user = await register({
        displayName: displayName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      saveAccessToken(user.accessToken);

      const redirectTo = orderId
        ? `/orders/${orderId}${token ? `?token=${encodeURIComponent(token)}` : ""}`
        : getDefaultHomeByRole(user.role);

      router.replace(redirectTo);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się utworzyć konta.");
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8">
      <h1 className="text-3xl font-semibold text-white">Utwórz konto</h1>
      <p className="mt-2 text-sm text-slate-300">Zyskaj dostęp do historii zamówień i ofert specjalnych.</p>

      {!!initialEmail && (
        <div className="mt-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-sm text-indigo-100">
          Rejestrując konto na adres <span className="font-semibold">{initialEmail}</span>, przypiszemy do niego
          Twoje wcześniejsze zamówienia gościnne.
        </div>
      )}

      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="text-xs text-slate-400">Imię i nazwisko</label>
          <Input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Anna Kowalska"
            autoComplete="name"
            className="mt-2"
            required
          />
        </div>
        <div>
          <label className="text-xs text-slate-400">Email</label>
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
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
            placeholder="you@example.com"
            autoComplete="email"
            className="mt-2"
            required
          />
        </div>
        <div>
          <label className="text-xs text-slate-400">Hasło</label>
          <Input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            placeholder="••••••••"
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
            placeholder="••••••••"
            autoComplete="new-password"
            className="mt-2"
            required
          />
        </div>

        {error && <p className="text-sm text-red-200">{error}</p>}

        <Button className="w-full" type="submit" disabled={submitting}>
          {submitting ? "Tworzenie konta..." : "Załóż konto"}
        </Button>
      </form>

      <p className="mt-6 text-xs text-slate-400">
        Masz już konto?{" "}
        <Link href={loginHref} className="text-primary hover:text-primary/80">
          Zaloguj się
        </Link>
      </p>
    </section>
  );
}