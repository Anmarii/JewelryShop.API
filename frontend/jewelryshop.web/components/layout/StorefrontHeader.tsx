"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, User } from "lucide-react";

import { CartNavLink } from "@/components/layout/CartNavLink";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { clearAccessToken, logout } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { getMeProfile } from "@/lib/api/me";
import { getAuthChangedEventName } from "@/lib/auth/accessToken";

const customerAccountLinks = [
  { href: "/account", label: "Panel klienta" },
  { href: "/account/orders", label: "Moje zamówienia" },
  { href: "/account/returns", label: "Moje zwroty" },
  { href: "/account/messages", label: "Wiadomości" },
  { href: "/account/points", label: "Moje punkty" },
];

export function StorefrontHeader() {
  const [open, setOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);
  const [authRole, setAuthRole] = React.useState<"Admin" | "Customer" | null>(null);
  const router = useRouter();
  const close = () => setOpen(false);

  React.useEffect(() => {
    let cancelled = false;

    async function syncRole() {
      try {
        const me = await getMeProfile();
        if (!cancelled) setAuthRole(me.role === "Admin" ? "Admin" : "Customer");
      } catch (e: unknown) {
        if (!cancelled) {
          if (e instanceof ApiError && e.status === 401) setAuthRole(null);
          else setAuthRole(null);
        }
      }
    }

    void syncRole();

    const authEvent = getAuthChangedEventName();
    const onAuthChange = () => { void syncRole(); };
    window.addEventListener(authEvent, onAuthChange);
    window.addEventListener("storage", onAuthChange);

    return () => {
      cancelled = true;
      window.removeEventListener(authEvent, onAuthChange);
      window.removeEventListener("storage", onAuthChange);
    };
  }, []);

  const accountHref = authRole === "Admin" ? "/admin" : "/account";

  async function onLogout() {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await logout();
      clearAccessToken();
      router.push("/account/login");
      router.refresh();
      close();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-white/95 backdrop-blur-xl">
      <div className="bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-700 px-6 py-2 text-center text-xs font-medium text-white">
        Limitowane akcje co 48h • Darmowa dostawa od 299 zł • Zwrot do 30 dni
      </div>

      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="inline-flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-onyx text-sm font-bold text-white shadow-soft">
            CJ
          </span>
          <div>
            <p className="text-lg font-semibold tracking-tight text-foreground">ChokaJewelry</p>
            <p className="text-xs text-muted-foreground">flash sale boutique</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
          <Link href="/products?collection=nowosci" className="transition hover:text-foreground">Nowości</Link>
          <Link href="/collections/ocean" className="transition hover:text-foreground">Kolekcje</Link>
          <CartNavLink />

          <div className="group relative">
            <Link href={accountHref} className="inline-flex items-center gap-1.5 transition hover:text-foreground">
              <User className="h-4 w-4" /> Konto
            </Link>

            <div className="invisible absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-zinc-200 bg-white p-2 opacity-0 shadow-lg transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              {authRole ? (
                <>
                  <nav className="space-y-1">
                    {customerAccountLinks.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="block rounded-lg px-3 py-2 text-sm text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-900"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </nav>
                  <div className="my-2 h-px bg-zinc-200" />
                  <button
                    type="button"
                    onClick={() => void onLogout()}
                    disabled={loggingOut}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-lime-700 transition hover:bg-lime-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loggingOut ? "Wylogowywanie..." : "Wyloguj"}
                  </button>
                </>
              ) : (
                <Link href="/account/login" className="block rounded-lg bg-lime-600 px-3 py-2 text-center text-sm font-medium text-white transition hover:bg-lime-700">
                  Zaloguj się
                </Link>
              )}
            </div>
          </div>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 md:flex">
            <Link href="/account/login" className="text-sm text-muted-foreground transition hover:text-foreground">
              Zaloguj się
            </Link>
          </div>

          <div className="md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Otwórz menu" className="rounded-full border-border/80">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>

              <SheetContent side="right" className="w-[320px] bg-white">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-3 text-left">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-onyx text-xs font-bold text-white">CJ</span>
                    ChokaJewelry
                  </SheetTitle>
                </SheetHeader>

                <nav className="mt-6 flex flex-col gap-2 text-sm">
                  <Link href="/products?collection=nowosci" onClick={close} className="rounded-xl px-3 py-2 hover:bg-muted">Nowości</Link>
                  <Link href="/collections/ocean" onClick={close} className="rounded-xl px-3 py-2 hover:bg-muted">Kolekcje</Link>
                  <div onClick={close} className="rounded-xl px-3 py-2 hover:bg-muted"><CartNavLink showPreview={false} /></div>
                  <Link href={accountHref} onClick={close} className="rounded-xl px-3 py-2 hover:bg-muted"><span className="inline-flex items-center gap-1.5"><User className="h-4 w-4" /> Konto</span></Link>

                  <div className="my-2 h-px bg-border" />

                  <Link href="/account/login" onClick={close} className="rounded-xl px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                    Zaloguj się
                  </Link>

                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}