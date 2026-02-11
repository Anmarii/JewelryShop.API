import "./globals.css";

export const metadata = {
  title: "JewelryShop",
  description: "Sklep z biżuterią",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl">
       <body className="min-h-screen bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
