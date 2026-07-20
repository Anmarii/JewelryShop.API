"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function StorefrontFooter() {
  const {t} = useI18n();
  return (
    <footer className="mt-16 border-t border-border bg-white">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-12 text-sm text-muted-foreground md:grid-cols-4">
        <div className="space-y-3 md:col-span-2">
          <p className="text-base font-semibold text-foreground">Choka</p>
          <p className="max-w-md">
            {t.footer.description}
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-medium text-foreground">{t.footer.shop}</p>
          <Link href="/products" className="block hover:text-foreground">
            {t.nav.new}
          </Link>
          <Link href="/products" className="block hover:text-foreground">
            {t.footer.bestsellers}
          </Link>
          <Link href="/cart" className="block hover:text-foreground">
            {t.common.cart}
          </Link>
        </div>

        <div className="space-y-2">
          <p className="font-medium text-foreground">{t.footer.contect}</p>
          <p>hello@jewelryshop.pl</p>
          <p>+48 123 456 789</p>
          <p className="text-xs">{t.footer.hours}</p>
        </div>
      </div>
    </footer>
  );
}