"use client";

/**
 * FontSizeControl — Accessible font size adjuster.
 *
 * Provides small / medium / large font-scale presets that modify
 * the CSS `--font-scale` custom property on the root element.
 * The user's preference is persisted in localStorage.
 *
 * Scale values:
 *   - Small:  0.875 (87.5%)
 *   - Medium: 1.0   (100% — default)
 *   - Large:  1.125 (112.5%)
 */
import { useEffect, useState, useCallback } from "react";

/** Available font size presets */
type FontSize = "small" | "medium" | "large";

/** Scale factors for each preset */
const SCALE_MAP: Record<FontSize, number> = {
    small: 0.875,
    medium: 1,
    large: 1.125,
};

/** Labels for screen readers */
const LABELS: Record<FontSize, string> = {
    small: "Small text",
    medium: "Default text",
    large: "Large text",
};

/** LocalStorage key for persisted preference */
const STORAGE_KEY = "medbadge-font-size";

/** Read stored font size preference or return default */
function getInitialFontSize(): FontSize {
    if (typeof window === "undefined") return "medium";
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "small" || stored === "medium" || stored === "large") return stored;
    return "medium";
}

/** Apply the font scale to the root element */
function applyFontScale(size: FontSize) {
    document.documentElement.style.setProperty("--font-scale", String(SCALE_MAP[size]));
}

export default function FontSizeControl() {
    const [fontSize, setFontSize] = useState<FontSize>("medium");
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const initial = getInitialFontSize();
        setFontSize(initial);
        applyFontScale(initial);
        setMounted(true);
    }, []);

    const handleChange = useCallback((size: FontSize) => {
        setFontSize(size);
        applyFontScale(size);
        localStorage.setItem(STORAGE_KEY, size);
    }, []);

    // Avoid hydration mismatch — render nothing until mounted
    if (!mounted) return null;

    return (
        <div
            role="group"
            aria-label="Font size"
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "2px",
                padding: "2px",
                background: "var(--surface-glass)",
                border: "1px solid var(--surface-glass-border)",
                borderRadius: "var(--radius-lg)",
            }}
        >
            {(["small", "medium", "large"] as FontSize[]).map((size) => (
                <button
                    key={size}
                    onClick={() => handleChange(size)}
                    aria-label={LABELS[size]}
                    aria-pressed={fontSize === size}
                    title={LABELS[size]}
                    style={{
                        padding: "0.25rem 0.5rem",
                        border: "none",
                        borderRadius: "var(--radius-md)",
                        background: fontSize === size ? "var(--primary-500)" : "transparent",
                        color: fontSize === size ? "white" : "var(--gray-400)",
                        cursor: "pointer",
                        fontFamily: "var(--font-sans)",
                        fontWeight: 600,
                        fontSize: size === "small" ? "0.75rem" : size === "large" ? "1rem" : "0.875rem",
                        lineHeight: 1,
                        transition: "all var(--transition-fast)",
                    }}
                >
                    A
                </button>
            ))}
        </div>
    );
}
