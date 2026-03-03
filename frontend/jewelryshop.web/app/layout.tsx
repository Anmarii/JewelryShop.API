import "./globals.css";

export const metadata = {
  title: "JewelryShop",
  description: "Sklep z biżuterią",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-gold/20 selection:text-foreground">
        {children}
      </body>
    </html>
  );
}