import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-center">
      <h1 className="text-4xl font-semibold text-white">404</h1>
      <p className="text-sm text-slate-400">Nie znaleźliśmy takiej strony.</p>
      <Link href="/" className="text-sm text-primary hover:text-primary/80">
        Wróć na stronę główną
      </Link>
    </div>
  );
}