"use client";

import Link from "next/link";
import { useMemo } from "react";

const STORAGE_LIST_URL_KEY = "products-list-url";

export function BackToProductsLink() {
  const href = useMemo(()=> {
    if(typeof window === "undefined") return "/products";
  

    const saved = sessionStorage.getItem(STORAGE_LIST_URL_KEY);
    if (!saved) return "/products";
    //Prevent open redirects and malformed values from session storage
    if (!saved?.startsWith("/products")) return "/products";
    return saved;
}, []);

  return (
    <Link href={href} scroll={false} className="hover:opacity-80">
      ← Wróć do produktów
    </Link>
  );
}