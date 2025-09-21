/**
 * i18n configuration for next-intl (SERVER-ONLY).
 * Re-exports shared constants from i18n-config.ts for convenience.
 *
 * Locale resolution order:
 * 1. Cookie ("NEXT_LOCALE") — persisted from language switcher
 * 2. Accept-Language header — browser preference
 * 3. Default locale ("en")
 */
import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { locales, defaultLocale, type Locale } from "./i18n-config";

// Re-export shared constants so existing server-side imports keep working
export { locales, defaultLocale, localeConfig, type Locale } from "./i18n-config";

/** Check if a string is a valid locale */
function isValidLocale(value: string | undefined): value is Locale {
    return locales.includes(value as Locale);
}

/**
 * Detect the user's preferred locale from cookies or Accept-Language header.
 */
async function detectLocale(): Promise<Locale> {
    // 1. Check cookie (set by language switcher)
    const cookieStore = await cookies();
    const cookieLocale = cookieStore.get("NEXT_LOCALE")?.value;
    if (isValidLocale(cookieLocale)) return cookieLocale;

    // 2. Check Accept-Language header
    const headerStore = await headers();
    const acceptLanguage = headerStore.get("accept-language");
    if (acceptLanguage) {
        // Parse "es-MX,es;q=0.9,en;q=0.8" format
        const preferred = acceptLanguage
            .split(",")
            .map((entry) => entry.trim().split(";")[0]!)
            .map((lang) => lang.split("-")[0]!) // "es-MX" → "es"
            .find((lang) => isValidLocale(lang));
        if (preferred && isValidLocale(preferred)) return preferred;
    }

    // 3. Fall back to default
    return defaultLocale;
}

export default getRequestConfig(async () => {
    const locale = await detectLocale();
    return {
        locale,
        messages: (await import(`./messages/${locale}.json`)).default,
    };
});
