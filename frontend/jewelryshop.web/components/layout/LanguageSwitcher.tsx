"use client";

import { useRouter } from "next/navigation";
import { locales, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/I18nProvider";

export function LanguageSwitcher() {
  const router = useRouter();
  const { locale, t } = useI18n();

  async function changeLocale(nextLocale: Locale) {
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: nextLocale }),
    });
    router.refresh();
  }

  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-border bg-white p-1 text-xs" aria-label={t.common.language}>
      {locales.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => void changeLocale(item)}
          className={`rounded-full px-2 py-1 font-semibold uppercase transition ${item === locale ? "bg-onyx text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
          aria-pressed={item === locale}
        >
          {item}
        </button>
      ))}
    </div>
  );
}