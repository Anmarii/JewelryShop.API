import Link from "next/link";

import { Card } from "@/components/ui/card";

export function CartEmptyState() {
  return (
    <Card className="rounded-2xl border border-zinc-200 bg-white p-8 text-zinc-600">
      Koszyk jest pusty. Dodaj produkty, aby przejść do checkoutu. {" "}
      <Link href="/products" className="font-medium text-lime-700 hover:text-lime-800">
        Przeglądaj produkty
      </Link>
      .
    </Card>
  );
}
