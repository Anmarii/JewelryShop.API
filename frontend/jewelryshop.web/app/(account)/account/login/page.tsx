"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAuthMe, login, type UserRole } from "@/features/auth/api";
import { isValidEmailFormat } from "@/lib/validation/auth";
import { useI18n } from "@/lib/i18n/I18nProvider";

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
  const { t } = useI18n();

  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectTo = useMemo(() => searchParams.get("redirect"), [searchParams]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    setError(null);
    setSubmitting(true);

    if (!isValidEmailFormat(email)) {
      setError(t.accountLogin.invalidEmail);
      setSubmitting(false);
      return;
    }
    try {
      const user = await login({ email: email.trim().toLowerCase(), password, rememberMe: true });
      let resolvedRole = user.role;

      try {
        const me = await getAuthMe();
        if (me?.role) resolvedRole = me.role;
      } catch {
        // Keep the role returned by login when the follow-up auth check is unavailable.
      }

      router.replace(getSafeRedirect(redirectTo, resolvedRole));
      return;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t.accountLogin.loginError);
      setSubmitting(false);
    }
  }

  const registerHref = `/account/register${email ? `?email=${encodeURIComponent(email.trim())}` : ""}`;

  return (
    <section className="overflow-hidden rounded-3xl border border-border bg-white shadow-card">
      <div className="bg-violet-red p-6 text-white">
        <p className="text-xs uppercase tracking-[0.2em] text-white/80">{t.accountLogin.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-semibold">{t.accountLogin.title}</h1>
        <p className="mt-2 text-sm text-white/85">{t.accountLogin.intro}</p>
      </div>

      <form className="space-y-4 p-6 md:p-8" onSubmit={onSubmit}>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t.accountLogin.emailLabel}</label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.accountLogin.emailPlaceholder} autoComplete="email" className="mt-2" required />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">{t.accountLogin.passwordLabel}</label>
          <div className="relative mt-2">
            <Input value={password} onChange={(e) => setPassword(e.target.value)} type={showPassword ? "text" : "password"} placeholder="••••••••" autoComplete="current-password" className="pr-11" required />
            <button type="button" onClick={() => setShowPassword((prev) => !prev)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-700" aria-label={showPassword ? t.accountLogin.hidePassword : t.accountLogin.showPassword}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <Button className="w-full rounded-full bg-accent text-accent-foreground hover:bg-accent/90" type="submit" disabled={submitting}>
          {submitting ? t.accountLogin.submitting : t.accountLogin.submit}
        </Button>
      </form>

      <p className="px-6 pb-7 text-xs text-muted-foreground md:px-8">
        {t.accountLogin.noAccount} <Link href={registerHref} className="font-semibold text-accent hover:text-accent/80">{t.accountLogin.register}</Link>
      </p>
    </section>
  );
}