"use client";

/**
 * ThemeToggle — Dark/Light theme switcher with system preference detection.
 *
 * Resolution order:
 * 1. localStorage("medbadge-theme") — persisted user choice
 * 2. prefers-color-scheme — OS-level preference
 * 3. "dark" (default)
 *
 * Sets `data-theme` attribute on <html> to toggle CSS custom properties.
 */
import { useEffect, useState, useCallback } from "react";

type Theme = "dark" | "light";

/** Read the stored theme or detect system preference */
function getInitialTheme(): Theme {
    if (typeof window === "undefined") return "dark";

    const stored = localStorage.getItem("medbadge-theme") as Theme | null;
    if (stored === "dark" || stored === "light") return stored;

    // Check system preference
    if (window.matchMedia("(prefers-color-scheme: light)").matches) {
        return "light";
    }
    return "dark";
}

/** Apply theme to the document root element */
function applyTheme(theme: Theme) {
    document.documentElement.setAttribute("data-theme", theme);
}

export default function ThemeToggle() {
    const [theme, setTheme] = useState<Theme>("dark");
    const [mounted, setMounted] = useState(false);

    // Initialize theme on mount (client-side only)
    useEffect(() => {
        const initial = getInitialTheme();
        setTheme(initial);
        applyTheme(initial);
        setMounted(true);

        // Listen for system preference changes
        const mql = window.matchMedia("(prefers-color-scheme: dark)");
        const handleChange = (e: MediaQueryListEvent) => {
            // Only auto-switch if user hasn't manually set a preference
            if (!localStorage.getItem("medbadge-theme")) {
                const newTheme: Theme = e.matches ? "dark" : "light";
                setTheme(newTheme);
                applyTheme(newTheme);
            }
        };

        mql.addEventListener("change", handleChange);
        return () => mql.removeEventListener("change", handleChange);
    }, []);

    const toggleTheme = useCallback(() => {
        const next: Theme = theme === "dark" ? "light" : "dark";
        setTheme(next);
        applyTheme(next);
        localStorage.setItem("medbadge-theme", next);
    }, [theme]);

    // Avoid hydration mismatch — render nothing until mounted
    if (!mounted) return null;

    return (
        <button
            id="theme-toggle"
            onClick={toggleTheme}
            className="btn-ghost"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            style={{
                fontSize: "1.25rem",
                lineHeight: 1,
                padding: "0.5rem",
                borderRadius: "var(--radius-md)",
                cursor: "pointer",
                transition: "transform var(--transition-fast)",
            }}
        >
            {theme === "dark" ? "☀️" : "🌙"}
        </button>
    );
}
