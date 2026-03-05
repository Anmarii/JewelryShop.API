"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login, saveAccessToken, type UserRole } from "@/lib/api/auth";

function getDefaultHomeByRole(role: UserRole) {
  return role === "Admin" ? "/admin" : "/account";
}

function getSafeRedirect(rawRedirect: string | null, role: UserRole) {
  if (!rawRedirect) return getDefaultHomeByRole(role);
  if (!rawRedirect.startsWith("/")) return getDefaultHomeByRole(role);

  if (role === "Customer" && rawRedirect.startsWith("/admin")) {
    return "/account";
  }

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
      const user = await login({
        email: email.trim().toLowerCase(),
        password,
        rememberMe: true,
      });

      saveAccessToken(user.accessToken);

      const target = getSafeRedirect(redirectTo, user.role);
      router.replace(target);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się zalogować.");
      setSubmitting(false);
    }
  }

  const registerHref = `/account/register${email ? `?email=${encodeURIComponent(email.trim())}` : ""}`;

  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8">
      <h1 className="text-3xl font-semibold text-white">Zaloguj się</h1>
      <p className="mt-2 text-sm text-slate-300">Witaj ponownie! Zaloguj się, aby zobaczyć swoje zamówienia.</p>

      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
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
          <label className="text-xs text-slate-400">Hasło</label>
          <Input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            className="mt-2"
            required
          />
        </div>

        {error && <p className="text-sm text-red-200">{error}</p>}

        <Button className="w-full" type="submit" disabled={submitting}>
          {submitting ? "Logowanie..." : "Zaloguj się"}
        </Button>
      </form>

      <p className="mt-6 text-xs text-slate-400">
        Nie masz konta?{" "}
        <Link href={registerHref} className="text-primary hover:text-primary/80">
          Zarejestruj się
        </Link>
      </p>
    </section>
  );
}