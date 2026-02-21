import Link from "next/link";

import { Button } from "@/components/ui/button";
import { CartNavLink } from "@/components/layout/CartNavLink";

export function StorefrontHeader() {
  return (
    <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-lg font-semibold tracking-wide text-primary">
          ChokaJewelry
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex">
          <Link href="/products" className="hover:text-white">
            Produkty
          </Link>
          
          <CartNavLink/>
          
          <Link href="/account" className="hover:text-white">
            Konto
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-slate-300 hover:text-white">
            Zaloguj się
          </Link>
          <Button variant="outline">Zamów</Button>
        </div>
      </div>
    </header>
  );
}