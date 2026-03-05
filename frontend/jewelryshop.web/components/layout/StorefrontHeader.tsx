"use client";

import * as React from "react";
import Link from "next/link";
import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CartNavLink } from "@/components/layout/CartNavLink";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function StorefrontHeader() {
  const [open, setOpen] = React.useState(false);

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/70 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        {/* Brand */}
        <Link href="/" className="inline-flex items-center gap-2 text-lg font-semibold tracking-wide text-foreground">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
            C
          </span>
          <span>ChokaJewelry</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <Link href="/products" className="hover:text-foreground">
            Produkty
          </Link>

          <CartNavLink />

          <Link href="/account" className="hover:text-foreground">
            Konto
          </Link>
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Desktop actions */}
          <div className="hidden items-center gap-3 md:flex">
            <Link href="/account/login" className="text-sm text-muted-foreground hover:text-foreground">
              Zaloguj się
            </Link>

            <Button className="bg-gold text-gold-foreground shadow-soft hover:opacity-95" variant="default" asChild>
              <Link href="/products">Zamów</Link>
            </Button>
          </div>

          {/* Mobile menu (Sheet) */}
          <div className="md:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Otwórz menu" className="border-border/60 bg-card/40">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>

              <SheetContent side="right" className="w-[320px]">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
                      C
                    </span>
                    <span>ChokaJewelry</span>
                  </SheetTitle>
                </SheetHeader>

                <nav className="mt-6 flex flex-col gap-2 text-sm">
                  <Link
                    href="/products"
                    onClick={close}
                    className="rounded-lg px-3 py-2 text-foreground hover:bg-muted"
                  >
                    Produkty
                  </Link>

                  {/* CartNavLink: jeśli wewnątrz jest Link, kliknięcie przejdzie.
                      Daję wrapper, żeby zamknąć drawer również po kliknięciu. */}
                  <div
                    onClick={close}
                    className="rounded-lg px-3 py-2 hover:bg-muted"
                  >
                    <CartNavLink />
                  </div>

                  <Link
                    href="/account"
                    onClick={close}
                    className="rounded-lg px-3 py-2 text-foreground hover:bg-muted"
                  >
                    Konto
                  </Link>

                  <div className="my-3 h-px bg-border" />

                  <Link
                    href="/account/login"
                    onClick={close}
                    className="rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    Zaloguj się
                  </Link>

                  <Button
                    className="bg-gold text-gold-foreground shadow-soft hover:opacity-95"
                    variant="default"
                    asChild
                    onClick={close}
                  >
                    <Link href="/products">Zamów</Link>
                  </Button>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}