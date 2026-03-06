/**
 * Shared i18n configuration constants.
 * This file is safe to import from both Server Components and Client Components.
 * It contains NO server-only imports (no next/headers, no cookies, etc.).
 */

/** All supported locales — ordered by global speaker count */
export const locales = ["en", "es", "hi", "fr", "de", "pt", "tr", "ja", "ko", "zh", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** Human-readable locale metadata for the language switcher */
export const localeConfig: Record<Locale, { label: string; nativeName: string; dir?: "rtl" }> = {
    en: { label: "English", nativeName: "English" },
    es: { label: "Spanish", nativeName: "Español" },
    hi: { label: "Hindi", nativeName: "हिन्दी" },
    fr: { label: "French", nativeName: "Français" },
    de: { label: "German", nativeName: "Deutsch" },
    pt: { label: "Portuguese", nativeName: "Português" },
    tr: { label: "Turkish", nativeName: "Türkçe" },
    ja: { label: "Japanese", nativeName: "日本語" },
    ko: { label: "Korean", nativeName: "한국어" },
    zh: { label: "Chinese", nativeName: "中文" },
    ar: { label: "Arabic", nativeName: "العربية", dir: "rtl" },
};
