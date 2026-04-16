"use client";

import { useEffect, useState } from "react";

import { ApiError } from "@/lib/api/client";
import { getMeProfile } from "@/features/account/api";

export function AccountCustomerHeader() {
  const [customerNumber, setCustomerNumber] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getMeProfile()
      .then((profile) => {
        if (!cancelled) setCustomerNumber(profile.customerNumber ?? null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 401) {
          setCustomerNumber(null);
          return;
        }
        setCustomerNumber(null);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!customerNumber) return null;

  return (
    <div className="mb-6 rounded-3xl border border-zinc-300 bg-zinc-50 px-8 py-5 shadow-sm">
      <p className="text-lg text-zinc-600">Numer klienta</p>
      <p className="text-[2.1rem] font-bold leading-none text-zinc-900">{customerNumber}</p>
    </div>
  );
}