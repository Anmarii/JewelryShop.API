"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, User } from "lucide-react";

import { CartNavLink } from "@/components/layout/CartNavLink";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function StorefrontHeader() {
  const [open, setOpen] = React.useState(false);
  const close = () => setOpen(false);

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
          <Link href="/products" className="transition hover:text-foreground">Nowości</Link>
          <Link href="/products" className="transition hover:text-foreground">Kampanie</Link>
          <CartNavLink />
          <Link href="/account" className="inline-flex items-center gap-1.5 transition hover:text-foreground"><User className="h-4 w-4" /> Konto</Link>
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 md:flex">
            <Link href="/account/login" className="text-sm text-muted-foreground transition hover:text-foreground">
              Zaloguj się
            </Link>
            <Button className="rounded-full bg-accent px-5 text-accent-foreground hover:bg-accent/90" asChild>
              <Link href="/products">Kup teraz</Link>
            </Button>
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
                  <Link href="/products" onClick={close} className="rounded-xl px-3 py-2 hover:bg-muted">Nowości</Link>
                  <Link href="/products" onClick={close} className="rounded-xl px-3 py-2 hover:bg-muted">Kampanie</Link>
                  <div onClick={close} className="rounded-xl px-3 py-2 hover:bg-muted"><CartNavLink showPreview={false} /></div>
                  <Link href="/account" onClick={close} className="rounded-xl px-3 py-2 hover:bg-muted"><span className="inline-flex items-center gap-1.5"><User className="h-4 w-4" /> Konto</span></Link>

                  <div className="my-2 h-px bg-border" />

                  <Link href="/account/login" onClick={close} className="rounded-xl px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                    Zaloguj się
                  </Link>

                  <Button className="mt-2 rounded-full bg-accent text-accent-foreground hover:bg-accent/90" asChild onClick={close}>
                    <Link href="/products">Kup teraz</Link>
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