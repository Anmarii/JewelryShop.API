"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const STORAGE_SCROLL_KEY = "products-scroll-y";
const STORAGE_PRODUCT_KEY = "products-last-clicked";
const STORAGE_LIST_URL_KEY = "products-list-url";

export function ProductsScrollRestore() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const qs = searchParams.toString();
    const currentUrl = `${pathname}${qs ? `?${qs}` : ""}`;
    const savedListUrl = sessionStorage.getItem(STORAGE_LIST_URL_KEY);

    if (!savedListUrl || savedListUrl !== currentUrl) return;

    const savedSlug = sessionStorage.getItem(STORAGE_PRODUCT_KEY);
    const savedScroll = sessionStorage.getItem(STORAGE_SCROLL_KEY);

    const restore = () => {
      if (savedSlug) {
        const el = document.getElementById(`product-${savedSlug}`);
        if (el) {
          el.scrollIntoView({ behavior: "auto", block: "center" });

          sessionStorage.removeItem(STORAGE_PRODUCT_KEY);
          sessionStorage.removeItem(STORAGE_SCROLL_KEY);
          sessionStorage.removeItem(STORAGE_LIST_URL_KEY);
          return;
        }
      }

      if (savedScroll) {
        window.scrollTo({
          top: Number(savedScroll),
          behavior: "auto",
        });
      }

      sessionStorage.removeItem(STORAGE_PRODUCT_KEY);
      sessionStorage.removeItem(STORAGE_SCROLL_KEY);
      sessionStorage.removeItem(STORAGE_LIST_URL_KEY);
    };

    const timeout = window.setTimeout(restore, 80);
    return () => window.clearTimeout(timeout);
  }, [pathname, searchParams]);

  return null;
}