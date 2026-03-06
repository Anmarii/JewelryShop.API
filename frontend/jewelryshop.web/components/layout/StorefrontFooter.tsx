import Link from "next/link";

export function StorefrontFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-white">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-6 py-12 text-sm text-muted-foreground md:grid-cols-4">
        <div className="space-y-3 md:col-span-2">
          <p className="text-base font-semibold text-foreground">ChokaJewelry</p>
          <p className="max-w-md">
            Lekki, nowoczesny sklep biżuteryjny inspirowany stylem klubów zakupowych: szybkie dropy, świeże kolekcje
            i dynamiczne promocje.
          </p>
        </div>

        <div className="space-y-2">
          <p className="font-medium text-foreground">Sklep</p>
          <Link href="/products" className="block hover:text-foreground">
            Nowości
          </Link>
          <Link href="/products" className="block hover:text-foreground">
            Bestsellery
          </Link>
          <Link href="/cart" className="block hover:text-foreground">
            Koszyk
          </Link>
        </div>

        <div className="space-y-2">
          <p className="font-medium text-foreground">Kontakt</p>
          <p>hello@jewelryshop.pl</p>
          <p>+48 123 456 789</p>
          <p className="text-xs">Pon–Pt 8:00–18:00</p>
        </div>
      </div>
    </footer>
  );
}