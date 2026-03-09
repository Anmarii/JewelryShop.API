"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_LIST_URL_KEY = "products-list-url";

export function BackToProductsLink() {
  const [href, setHref] = useState("/products");

  useEffect(() => {
    const saved = sessionStorage.getItem(STORAGE_LIST_URL_KEY);
    if (saved) {
      setHref(saved);
    }
  }, []);

  return (
    <Link href={href} scroll={false} className="hover:opacity-80">
      ← Wróć do produktów
    </Link>
  );
}