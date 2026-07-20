import { cookies } from "next/headers";
import { defaultLocale, isLocale, localeCookieName } from "@/lib/i18n/config";
import { dictionaries } from "@/lib/i18n/dictionaries";

export async function getServerI18n() {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(localeCookieName)?.value;
  const locale = isLocale(cookieLocale) ? cookieLocale : defaultLocale;

  return { locale, dictionary: dictionaries[locale] };
}