"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { restoreCartFromOrder, restoreCartFromPublicOrder } from "@/features/orders/api";
type Props = {
  orderId?: string;
  token?: string;
};

export default function CancelActions({ orderId, token }: Props) {
  const router = useRouter();
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-5 flex flex-wrap gap-4">
      {orderId && (
        <>
          <Link href={`/account/orders/${orderId}`} className="text-primary underline hover:text-primary/80">
            Otwórz zamówienie w koncie
          </Link>
          <Link href={`/orders/${orderId}${token ? `?token=${encodeURIComponent(token)}` : ""}`} className="text-zinc-700 underline hover:text-zinc-900">
            Zobacz podgląd zamówienia
          </Link>
          <button
            type="button"
            className="text-zinc-700 underline hover:text-zinc-900 disabled:opacity-60"
            disabled={restoring}
            onClick={async () => {
              setError(null);
              setRestoring(true);
              try {
                if (token) {
                  await restoreCartFromPublicOrder(orderId, token);
                } else {
                  await restoreCartFromOrder(orderId);
                }

                router.push("/cart");
                router.refresh();
              } catch (e: unknown) {
                setError(e instanceof Error ? e.message : "Nie udało się wrócić do koszyka tego zamówienia.");
                setRestoring(false);
              }
            }}
          >
            {restoring ? "Przywracanie koszyka..." : "Wróć do koszyka tego zamówienia"}
          </button>
        </>
      )}
      <Link href="/account/orders" className="text-zinc-700 underline hover:text-zinc-900">
        Lista zamówień
      </Link>
      <Link href="/cart" className="text-zinc-700 underline hover:text-zinc-900">
        Wróć do koszyka
      </Link>
      {error && <p className="basis-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
