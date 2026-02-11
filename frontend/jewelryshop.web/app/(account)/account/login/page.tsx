import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  return (
    <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-8">
      <h1 className="text-3xl font-semibold text-white">Zaloguj się</h1>
      <p className="mt-2 text-sm text-slate-300">Witaj ponownie! Zaloguj się, aby zobaczyć swoje zamówienia.</p>

      <div className="mt-6 space-y-4">
        <div>
          <label className="text-xs text-slate-400">Email</label>
          <Input placeholder="you@example.com" className="mt-2" />
        </div>
        <div>
          <label className="text-xs text-slate-400">Hasło</label>
          <Input type="password" placeholder="••••••••" className="mt-2" />
        </div>
        <Button className="w-full">Zaloguj się</Button>
      </div>

      <p className="mt-6 text-xs text-slate-400">
        Nie masz konta?{" "}
        <Link href="/register" className="text-primary hover:text-primary/80">
          Zarejestruj się
        </Link>
      </p>
    </section>
  );
}