"use client";

/**
 * QRCodeDisplay — Renders a QR code that links to the on-chain verification URL.
 *
 * Uses the `qrcode` library to generate a Data URL from the verification link,
 * then renders it as an <img>. Supports custom sizing and themed styling.
 *
 * @example
 *   <QRCodeDisplay tokenId="42" />
 */
import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QRCodeDisplayProps {
    /** Token ID to encode in the verification URL */
    tokenId: string;
    /** QR code pixel size (default: 200) */
    size?: number;
}

/** Base URL for the public verification page */
const VERIFY_BASE_URL = typeof window !== "undefined"
    ? `${window.location.origin}/verify`
    : "/verify";

export default function QRCodeDisplay({ tokenId, size = 200 }: QRCodeDisplayProps) {
    const [dataUrl, setDataUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const verifyUrl = `${VERIFY_BASE_URL}?token=${tokenId}`;

        QRCode.toDataURL(verifyUrl, {
            width: size,
            margin: 2,
            color: {
                dark: "#0d8be0",  // primary-500 as QR dot color
                light: "#ffffff",
            },
            errorCorrectionLevel: "M",
        })
            .then(setDataUrl)
            .catch(() => setError("Failed to generate QR code"));
    }, [tokenId, size]);

    if (error) {
        return (
            <div style={{ textAlign: "center", color: "var(--danger)", fontSize: "0.875rem" }}>
                {error}
            </div>
        );
    }

    if (!dataUrl) {
        return (
            <div
                className="skeleton"
                style={{ width: size, height: size, borderRadius: "var(--radius-lg)" }}
                aria-label="Loading QR code..."
            />
        );
    }

    return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--space-2)" }}>
            <img
                src={dataUrl}
                alt={`QR code to verify token #${tokenId}`}
                width={size}
                height={size}
                style={{
                    borderRadius: "var(--radius-lg)",
                    border: "2px solid var(--surface-glass-border)",
                }}
            />
            <span style={{ fontSize: "0.75rem", color: "var(--gray-500)" }}>
                Scan to verify on-chain
            </span>
        </div>
    );
}
