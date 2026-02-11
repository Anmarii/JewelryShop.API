"use client";

import { useEffect } from "react";

export default function Error({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-center">
      <h1 className="text-3xl font-semibold text-white">Coś poszło nie tak</h1>
      <p className="text-sm text-slate-400">Spróbuj ponownie za chwilę.</p>
    </div>
  );
}