import "./globals.css";
import { I18nProvider } from "@/lib/i18n/I18nProvider";
import { getServerI18n } from "@/lib/i18n/server";

export const metadata = {
  title: "JewelryShop",
  description: "Sklep z biżuterią",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, dictionary } = await getServerI18n();
  return (
    <html lang="{locale}">
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-gold/20 selection:text-foreground">
        <I18nProvider locale={locale} dictionary={dictionary}>{children}</I18nProvider>
      </body>
    </html>
  );
}