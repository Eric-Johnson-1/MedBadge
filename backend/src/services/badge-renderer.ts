/**
 * Dynamic badge rendering service.
 * Generates SVG badge images using Satori, with optional PNG/WebP conversion via Sharp.
 * The badge visual changes daily based on date + tokenId hash, achieving zero-Gas visual updates.
 */
import satori from "satori";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { VaccinationRecord, VaccineType, BadgeRenderOptions } from "../types";
import { RecordStatus } from "../types";
import { getRecord, getVaccineType } from "./chain-reader";

// ═══════════════════════════════════════════════════════════════════════
//                    Font Loading (cached singleton)
// ═══════════════════════════════════════════════════════════════════════

/** Cached font data — loaded once at first render, then reused */
let cachedFontData: ArrayBuffer | null = null;

/**
 * Load the Inter font for Satori rendering.
 * Tries local bundled font first, falls back to Google Fonts CDN.
 * Caches the result globally so only the first call incurs I/O.
 */
async function loadFont(): Promise<ArrayBuffer> {
    if (cachedFontData) return cachedFontData;

    // Try loading bundled font file first (woff2 or ttf)
    const fontDir = join(import.meta.dir, "..", "..", "assets", "fonts");
    const fontPaths = [
        join(fontDir, "Inter-Regular.woff2"),
        join(fontDir, "Inter-Regular.ttf"),
    ];

    for (const fontPath of fontPaths) {
        try {
            const buffer = await readFile(fontPath);
            cachedFontData = buffer.buffer as ArrayBuffer;
            return cachedFontData;
        } catch {
            // File not found — try next path
        }
    }

    // Fallback: fetch from Google Fonts CDN
    try {
        const response = await fetch(
            "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfAZ9hiA.woff2",
        );
        if (response.ok) {
            cachedFontData = await response.arrayBuffer();
            return cachedFontData;
        }
    } catch {
        // CDN fetch failed — proceed with empty font (Satori fallback)
    }

    // Last resort: return empty buffer (Satori will use system fallback)
    cachedFontData = new ArrayBuffer(0);
    return cachedFontData;
}

// ═══════════════════════════════════════════════════════════════════════
//                    Color & Gradient Generation
// ═══════════════════════════════════════════════════════════════════════

/** Generate a deterministic hash code from a string */
function hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash + char) | 0;
    }
    return Math.abs(hash);
}

/** Generate a gradient color pair based on a seed */
function generateGradient(seed: number): { from: string; to: string } {
    const hue1 = seed % 360;
    const hue2 = (hue1 + 40 + (seed % 80)) % 360;
    return {
        from: `hsl(${hue1}, 70%, 50%)`,
        to: `hsl(${hue2}, 80%, 40%)`,
    };
}

/** Get status-specific properties */
function getStatusStyle(status: RecordStatus) {
    if (status === RecordStatus.Revoked) {
        return { label: "REVOKED", color: "#ef4444", opacity: 0.5 };
    }
    return { label: "VERIFIED", color: "#22c55e", opacity: 1.0 };
}

// ═══════════════════════════════════════════════════════════════════════
//                    Badge Markup Builder
// ═══════════════════════════════════════════════════════════════════════

/** Build the badge markup object for Satori rendering */
function buildBadgeMarkup(props: {
    record: VaccinationRecord;
    vaccine: VaccineType;
    gradientColors: { from: string; to: string };
    today: string;
    statusStyle: { label: string; color: string; opacity: number };
    size: number;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
}): any {
    const { record, vaccine, gradientColors, today, statusStyle, size } = props;
    const scale = size / 512;

    const children: unknown[] = [
        // MedBadge Logo
        {
            type: "div",
            props: {
                style: {
                    fontSize: 24 * scale,
                    fontWeight: 700,
                    letterSpacing: 2,
                    marginBottom: 8 * scale,
                },
                children: "🛡️ MEDBADGE",
            },
        },
        // Vaccine Name (large)
        {
            type: "div",
            props: {
                style: {
                    fontSize: 48 * scale,
                    fontWeight: 800,
                    textAlign: "center" as const,
                    marginBottom: 4 * scale,
                },
                children: vaccine.name,
            },
        },
        // Dose info
        {
            type: "div",
            props: {
                style: {
                    fontSize: 28 * scale,
                    fontWeight: 600,
                    marginBottom: 16 * scale,
                    opacity: 0.9,
                },
                children: `Dose ${record.dose} of ${vaccine.maxDoses}`,
            },
        },
        // Vaccination date
        {
            type: "div",
            props: {
                style: {
                    fontSize: 18 * scale,
                    opacity: 0.8,
                    marginBottom: 8 * scale,
                },
                children: `Vaccinated: ${new Date(record.timestamp * 1000).toLocaleDateString("en-US")}`,
            },
        },
    ];

    // Expiration (if applicable)
    if (record.expirationTimestamp > 0) {
        children.push({
            type: "div",
            props: {
                style: {
                    fontSize: 16 * scale,
                    opacity: 0.7,
                },
                children: `Expires: ${new Date(record.expirationTimestamp * 1000).toLocaleDateString("en-US")}`,
            },
        });
    }

}
