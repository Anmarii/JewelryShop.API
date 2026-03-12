"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clearAccessToken, getAuthMe, login, saveAccessToken, type UserRole } from "@/lib/api/auth";

function getDefaultHomeByRole(role: UserRole) {
  return role === "Admin" ? "/admin" : "/account";
}

function getSafeRedirect(rawRedirect: string | null, role: UserRole) {
  if (!rawRedirect) return getDefaultHomeByRole(role);
  if (!rawRedirect.startsWith("/")) return getDefaultHomeByRole(role);

  if (role === "Customer" && rawRedirect.startsWith("/admin")) return "/account";
  if (role === "Admin" && rawRedirect.startsWith("/account")) return "/admin";

  return rawRedirect;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo = useMemo(() => searchParams.get("redirect"), [searchParams]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setSubmitting(true);

    try {
      clearAccessToken();
      const user = await login({ email: email.trim().toLowerCase(), password, rememberMe: true });
      saveAccessToken(user.accessToken);

      let resolvedRole = user.role;
    try {
      const me = await getAuthMe();
      console.log("AUTH ME:", me);
      resolvedRole = me.role;
    } catch (err) {
      console.log("AUTH ME ERROR:", err);
    }

    const target = getSafeRedirect(redirectTo, resolvedRole);
    console.log("RESOLVED ROLE:", resolvedRole);
    console.log("REDIRECT TARGET:", target);

      router.replace(getSafeRedirect(redirectTo, resolvedRole));
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się zalogować.");
      setSubmitting(false);
    }
  }

  const registerHref = `/account/register${email ? `?email=${encodeURIComponent(email.trim())}` : ""}`;

  return (
    <section className="overflow-hidden rounded-3xl border border-border bg-white shadow-card">
      <div className="bg-violet-red p-6 text-white">
        <p className="text-xs uppercase tracking-[0.2em] text-white/80">Konto</p>
        <h1 className="mt-2 text-3xl font-semibold">Zaloguj się</h1>
        <p className="mt-2 text-sm text-white/85">Sprawdź zamówienia, status płatności i historię zakupów.</p>
      </div>

      <form className="space-y-4 p-6 md:p-8" onSubmit={onSubmit}>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Email</label>
          <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className="mt-2" required />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Hasło</label>
          <Input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="••••••••" autoComplete="current-password" className="mt-2" required />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <Button className="w-full rounded-full bg-accent text-accent-foreground hover:bg-accent/90" type="submit" disabled={submitting}>
          {submitting ? "Logowanie..." : "Zaloguj się"}
        </Button>
      </form>

      <p className="px-6 pb-7 text-xs text-muted-foreground md:px-8">
        Nie masz konta? <Link href={registerHref} className="font-semibold text-accent hover:text-accent/80">Zarejestruj się</Link>
      </p>
    </section>
  );
}