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

    // Status badge
    children.push({
        type: "div",
        props: {
            style: {
                marginTop: 20 * scale,
                padding: `${6 * scale}px ${16 * scale}px`,
                background: statusStyle.color,
                borderRadius: 20 * scale,
                fontSize: 14 * scale,
                fontWeight: 700,
                letterSpacing: 1,
            },
            children: statusStyle.label,
        },
    });

    // Token ID & date watermark
    children.push(
        {
            type: "div",
            props: {
                style: {
                    position: "absolute" as const,
                    bottom: 12 * scale,
                    right: 16 * scale,
                    fontSize: 10 * scale,
                    opacity: 0.4,
                },
                children: today,
            },
        },
        {
            type: "div",
            props: {
                style: {
                    position: "absolute" as const,
                    bottom: 12 * scale,
                    left: 16 * scale,
                    fontSize: 10 * scale,
                    opacity: 0.4,
                },
                children: `#${record.tokenId.toString()}`,
            },
        },
    );

    return {
        type: "div",
        props: {
            style: {
                display: "flex",
                flexDirection: "column" as const,
                alignItems: "center",
                justifyContent: "center",
                width: size,
                height: size,
                background: `linear-gradient(135deg, ${gradientColors.from}, ${gradientColors.to})`,
                borderRadius: 32 * scale,
                padding: 32 * scale,
                fontFamily: "Inter, sans-serif",
                color: "white",
                opacity: statusStyle.opacity,
                position: "relative" as const,
            },
            children,
        },
    };
}

// ═══════════════════════════════════════════════════════════════════════
//                    Public Rendering API
// ═══════════════════════════════════════════════════════════════════════

/**
 * Render a badge for a given token ID.
 * The badge visual changes daily based on the date, providing natural anti-screenshot protection.
 *
 * @param tokenId - The SBT token ID
 * @param options - Rendering options (language, format, size)
 * @returns Buffer containing the rendered badge image
 */
export async function renderBadge(
    tokenId: number,
    options: BadgeRenderOptions,
): Promise<{ buffer: Buffer; contentType: string }> {
    // 1. Fetch on-chain data (view calls, zero Gas)
    const record = await getRecord(BigInt(tokenId));
    if (!record) {
        throw new Error(`Token ${tokenId} not found`);
    }

    const vaccine = await getVaccineType(record.vaccineTypeId);
    if (!vaccine) {
        throw new Error(`Vaccine type ${record.vaccineTypeId} not found`);
    }

    // 2. Generate dynamic visual elements (changes daily)
    const today = new Date().toISOString().split("T")[0]!;
    const colorSeed = hashCode(`${tokenId}:${today}`);
    const gradientColors = generateGradient(colorSeed);
    const statusStyle = getStatusStyle(record.status);

    // 3. Load font and build badge markup
    const fontData = await loadFont();

    const element = buildBadgeMarkup({
        record,
        vaccine,
        gradientColors,
        today,
        statusStyle,
        size: options.size,
    });

    // 4. Render SVG with Satori (with proper font configuration)
    const fonts = fontData.byteLength > 0
        ? [{ name: "Inter", data: fontData, weight: 400 as const, style: "normal" as const }]
        : [];

    const svg = await satori(element, {
        width: options.size,
        height: options.size,
        fonts,
    });

    // 5. Convert format if needed
    if (options.format === "svg") {
        return {
            buffer: Buffer.from(svg),
            contentType: "image/svg+xml",
        };
    }

    const sharpInstance = sharp(Buffer.from(svg));

    if (options.format === "png") {
        return {
            buffer: await sharpInstance.png().toBuffer(),
            contentType: "image/png",
        };
    }

    return {
        buffer: await sharpInstance.webp({ quality: 90 }).toBuffer(),
        contentType: "image/webp",
    };
}

/**
 * Generate OpenSea-compatible metadata JSON for a token.
 * The `image` field points to the dynamic rendering endpoint.
 */
export async function generateMetadataJSON(
    tokenId: number,
    apiBaseUrl: string,
): Promise<object | null> {
    const record = await getRecord(BigInt(tokenId));
    if (!record) return null;

    const vaccine = await getVaccineType(record.vaccineTypeId);
    if (!vaccine) return null;

    const vaccinationDate = new Date(record.timestamp * 1000).toISOString().split("T")[0];

    return {
        name: `MedBadge — ${vaccine.name} Dose ${record.dose}`,
        description: `Vaccination record: ${vaccine.name} (${vaccine.fullName}), Dose ${record.dose} of ${vaccine.maxDoses}. Issued on ${vaccinationDate}.`,
        image: `${apiBaseUrl}/api/v1/badge/${tokenId}?format=png&size=512`,
        external_url: `${apiBaseUrl}/token/${tokenId}`,
        attributes: [
            { trait_type: "Vaccine Type", value: vaccine.name },
            { trait_type: "Vaccine Full Name", value: vaccine.fullName },
            { trait_type: "Dose", value: record.dose },
            { trait_type: "Max Doses", value: vaccine.maxDoses },
            { trait_type: "Vaccination Date", display_type: "date", value: record.timestamp },
            { trait_type: "Expiration Date", display_type: "date", value: record.expirationTimestamp },
            { trait_type: "Requires Booster", value: vaccine.requiresBooster ? "Yes" : "No" },
            { trait_type: "Soulbound", value: "Yes" },
            { trait_type: "Record Status", value: record.status === RecordStatus.Revoked ? "Revoked" : "Active" },
            { trait_type: "Issuer", value: record.registrar },
        ],
    };
}
