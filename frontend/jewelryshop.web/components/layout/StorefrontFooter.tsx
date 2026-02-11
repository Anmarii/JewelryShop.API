export function StorefrontFooter() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950/80 py-8 text-sm text-slate-400">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-base font-semibold text-slate-100">JewelryShop</div>
          <p className="text-slate-400">Biżuteria tworzona z pasją w Polsce.</p>
        </div>
        <div className="space-y-1 text-right">
          <div>Kontakt: hello@jewelryshop.pl</div>
          <div>Infolinia: +48 123 456 789</div>
        </div>
      </div>
    </footer>
  );
}