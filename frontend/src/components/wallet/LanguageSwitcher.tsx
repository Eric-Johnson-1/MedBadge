"use client";

/**
 * LanguageSwitcher — international language dropdown.
 * Displays current language with a globe icon, opens a dropdown with all supported languages.
 * Sets a cookie ("NEXT_LOCALE") and reloads the page to apply the new locale.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { locales, localeConfig, type Locale } from "@/i18n-config";
import styles from "./LanguageSwitcher.module.css";

export function LanguageSwitcher() {
    const [isOpen, setIsOpen] = useState(false);
    const [currentLocale] = useState<Locale>(() => {
        // Read locale from cookie on mount (lazy initializer — no effect needed)
        if (typeof document === "undefined") return "en";
        const match = document.cookie
            .split("; ")
            .find((row) => row.startsWith("NEXT_LOCALE="))
            ?.split("=")[1];
        return match && locales.includes(match as Locale) ? (match as Locale) : "en";
    });
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSwitch = useCallback((locale: Locale) => {
        // Set cookie (valid for 1 year)
        document.cookie = `NEXT_LOCALE=${locale};path=/;max-age=${60 * 60 * 24 * 365};SameSite=Lax`;
        setIsOpen(false);
        // Reload to apply server-side locale change
        window.location.reload();
    }, []);

    const current = localeConfig[currentLocale];

    return (
        <div className={styles.wrapper} ref={dropdownRef}>
            <button
                className={styles.trigger}
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Select language"
                aria-expanded={isOpen}
                aria-haspopup="listbox"
            >
                <svg
                    className={styles.globeIcon}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                <span className={styles.currentLabel}>{current.nativeName}</span>
                <svg
                    className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`}
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                >
                    <path d="M6 9l6 6 6-6" />
                </svg>
            </button>

            {isOpen && (
                <div className={styles.dropdown} role="listbox" aria-label="Available languages">
                    {locales.map((code) => {
                        const config = localeConfig[code];
                        const isActive = code === currentLocale;
                        return (
                            <button
                                key={code}
                                className={`${styles.option} ${isActive ? styles.active : ""}`}
                                onClick={() => handleSwitch(code)}
                                role="option"
                                aria-selected={isActive}
                            >
                                <span className={styles.nativeName}>{config.nativeName}</span>
                                <span className={styles.englishName}>{config.label}</span>
                                {isActive && (
                                    <svg
                                        className={styles.checkIcon}
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
