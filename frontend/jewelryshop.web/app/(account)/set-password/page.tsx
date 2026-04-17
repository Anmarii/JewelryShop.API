"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerFromOrder } from "@/features/auth/api";
import { getPasswordStrengthError, isValidEmailFormat } from "@/lib/validation/auth";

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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

    if (!isValidEmailFormat(email) || !isValidEmailFormat(confirmEmail)) {
      setError("Podaj poprawny adres e-mail.");
      return;
    }

    const passwordError = getPasswordStrengthError(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError("Hasła nie są identyczne.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
        await registerFromOrder({
        email: email.trim().toLowerCase(),
        password,
        displayName: displayName.trim() || undefined,
        orderId,
        token,
      });


      router.replace(`/account/orders/${orderId}`);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Nie udało się ustawić hasła.");
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h1 className="text-4xl font-bold text-zinc-900">Ustaw hasło do konta</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Dokończ konfigurację konta po zakupie gościnnym i śledź zamówienie w strefie klienta.
        </p>
      </div>

      <form className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm" onSubmit={onSubmit}>
        <div>
          <label className="text-xs text-zinc-500">Email</label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="mt-2"
            required
          />
        </div>

        <div>
          <label className="text-xs text-zinc-500">Powtórz email</label>
          <Input
            type ="email"
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            autoComplete="email"
            className="mt-2"
            required
          />
        </div>

        <div>
          <label className="text-xs text-zinc-500">Imię i nazwisko (opcjonalnie)</label>
          <Input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            autoComplete="name"
            className="mt-2"
          />
        </div>

        <div>
          <label className="text-xs text-zinc-500">Nowe hasło</label>
          <div className="relative mt-2">
            <Input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              className="pr-11"
              required
            />
            <button type="button" onClick={() => setShowPassword((prev) => !prev)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700" aria-label={showPassword ? "Ukryj hasło" : "Pokaż hasło"}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="text-xs text-zink-500">Powtórz hasło</label>
          <div className="relative mt-2">
            <Input
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              className="pr-11"
              required
            />
            <button type="button" onClick={() => setShowConfirmPassword((prev) => !prev)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700" aria-label={showConfirmPassword ? "Ukryj hasło" : "Pokaż hasło"}>
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <p className="text-xs text-zinc-500">Hasło: min. 8 znaków, 1 wielka litera, 1 cyfra, 1 znak specjalny.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}

        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? "Zapisywanie..." : "Ustaw hasło i przejdź do konta"}
        </Button>
      </form>

      <p className=" text-xs text-zinc-500">
        Masz już konto? <Link className="text-primary hover:text-primary/80" href="/account/login">Zaloguj się</Link>
      </p>
    </section>
  );
}