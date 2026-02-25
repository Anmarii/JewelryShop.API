export function StorefrontFooter() {
  return (
    <footer className="relative mt-14 border-t border-border bg-card/70 py-10 text-sm text-muted-foreground backdrop-blur">
      <div className="pointer-events-none absolute inset-0 bg-leaf-sheen opacity-45" />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="text-base font-semibold text-foreground">JewelryShop</div>
          <p>Biżuteria tworzona z pasją w Polsce.</p>
          <div className="mt-2 inline-flex items-center gap-2 text-xs">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Rainforest mood • ręczna praca • premium detale
          </div>
        </div>

        <div className="space-y-1 md:text-right">
          <div>
            Kontakt: <span className="text-foreground">hello@jewelryshop.pl</span>
          </div>
          <div>
            Infolinia: <span className="text-foreground">+48 123 456 789</span>
          </div>
        </div>
      </div>
    </footer>
  );
}