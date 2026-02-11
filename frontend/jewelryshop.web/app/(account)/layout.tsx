export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-950">
      <main className="mx-auto w-full max-w-4xl px-6 py-12">{children}</main>
    </div>
  );
}