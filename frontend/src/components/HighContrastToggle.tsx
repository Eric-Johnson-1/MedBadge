"use client";

/**
 * HighContrastToggle — Toggle high contrast mode for improved visibility.
 *
 * Sets `data-contrast="high"` on the <html> element to activate
 * high-contrast CSS overrides. Persists the user's choice in localStorage.
 */
import { useEffect, useState, useCallback } from "react";

/** LocalStorage key */
const STORAGE_KEY = "medbadge-high-contrast";

export default function HighContrastToggle() {
    const [enabled, setEnabled] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        const isEnabled = stored === "true";
        setEnabled(isEnabled);
        applyContrast(isEnabled);
        setMounted(true);
    }, []);

    const toggle = useCallback(() => {
        const next = !enabled;
        setEnabled(next);
        applyContrast(next);
        localStorage.setItem(STORAGE_KEY, String(next));
    }, [enabled]);

    if (!mounted) return null;

    return (
        <button
            id="high-contrast-toggle"
            onClick={toggle}
            className="btn-ghost"
            aria-label={enabled ? "Disable high contrast" : "Enable high contrast"}
            aria-pressed={enabled}
            title={enabled ? "Disable high contrast" : "Enable high contrast"}
            style={{
                fontSize: "1.1rem",
                lineHeight: 1,
                padding: "0.5rem",
                borderRadius: "var(--radius-md)",
                cursor: "pointer",
                transition: "transform var(--transition-fast)",
                opacity: enabled ? 1 : 0.6,
            }}
        >
            ◐
        </button>
    );
}

/** Apply or remove the high-contrast data attribute */
function applyContrast(enabled: boolean) {
    if (enabled) {
        document.documentElement.setAttribute("data-contrast", "high");
    } else {
        document.documentElement.removeAttribute("data-contrast");
    }
}
