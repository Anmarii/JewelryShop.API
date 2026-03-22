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
      const user = await register({ displayName: displayName.trim(), email: email.trim().toLowerCase(), password });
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
    <section className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Konto</p>
        <h1 className="mt-2 text-4xl font-bold text-zinc-900">Utwórz konto</h1>
        <p className="mt-2 text-sm text-zinc-600">Zyskaj dostęp do historii zamówień i ofert specjalnych.</p>
      </div>

      {!!initialEmail && (
        <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-900">
          Rejestrując konto na adres <span className="font-semibold">{initialEmail}</span>, przypiszemy do niego Twoje wcześniejsze zamówienia gościnne.
        </div>
      )}

      <form className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-8" onSubmit={onSubmit}>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Imię i nazwisko</label>
          <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Anna Kowalska" autoComplete="name" className="mt-2" required />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Email</label>
          <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className="mt-2" required />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Powtórz email</label>
          <Input value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className="mt-2" required />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Hasło</label>
          <Input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="••••••••" autoComplete="new-password" className="mt-2" required />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Powtórz hasło</label>
          <Input value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} type="password" placeholder="••••••••" autoComplete="new-password" className="mt-2" required />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <Button className="w-full rounded-full bg-accent text-accent-foreground hover:bg-accent/90" type="submit" disabled={submitting}>
          {submitting ? "Tworzenie konta..." : "Załóż konto"}
        </Button>
      </form>

      <p className="text-xs text-muted-foreground">
        Masz już konto? <Link href={loginHref} className="font-semibold text-accent hover:text-accent/80">Zaloguj się</Link>
      </p>
    </section>
  );
}