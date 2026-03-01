"use client";

/**
 * Skeleton — Reusable loading placeholder component.
 *
 * Uses the `.skeleton` CSS class defined in globals.css for the
 * pulse animation. Supports customizable width, height, and border radius.
 *
 * @example
 *   <Skeleton width="100%" height="1.5rem" />
 *   <Skeleton width="200px" height="200px" borderRadius="var(--radius-xl)" />
 */

interface SkeletonProps {
    /** CSS width value (default: "100%") */
    width?: string;
    /** CSS height value (default: "1rem") */
    height?: string;
    /** CSS border-radius value (default: "var(--radius-md)") */
    borderRadius?: string;
    /** Additional CSS class names */
    className?: string;
}

export default function Skeleton({
    width = "100%",
    height = "1rem",
    borderRadius = "var(--radius-md)",
    className = "",
}: SkeletonProps) {
    return (
        <div
            className={`skeleton ${className}`}
            style={{ width, height, borderRadius }}
            role="status"
            aria-label="Loading..."
        />
    );
}

/**
 * RecordCardSkeleton — Loading state for vaccination record cards.
 * Mimics the layout of a real record card with placeholder shapes.
 */
export function RecordCardSkeleton() {
    return (
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            {/* Header row: badge + status */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Skeleton width="80px" height="1.5rem" borderRadius="var(--radius-full)" />
                <Skeleton width="60px" height="1.25rem" borderRadius="var(--radius-full)" />
            </div>

            {/* Vaccine name */}
            <Skeleton width="70%" height="1.75rem" />

            {/* Details: dose, date, issuer */}
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                <Skeleton width="45%" height="1rem" />
                <Skeleton width="55%" height="1rem" />
                <Skeleton width="40%" height="1rem" />
            </div>

            {/* Action buttons */}
            <div style={{ display: "flex", gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
                <Skeleton width="100px" height="2.25rem" borderRadius="var(--radius-lg)" />
                <Skeleton width="100px" height="2.25rem" borderRadius="var(--radius-lg)" />
            </div>
        </div>
    );
}

/**
 * LevelDisplaySkeleton — Loading state for the user level/progress card.
 * Mimics level badge, XP bar, and perks list.
 */
export function LevelDisplaySkeleton() {
    return (
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
            {/* Level badge */}
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
                <Skeleton width="48px" height="48px" borderRadius="var(--radius-full)" />
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
                    <Skeleton width="120px" height="1.25rem" />
                    <Skeleton width="80px" height="0.875rem" />
                </div>
            </div>

            {/* XP Progress bar */}
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                <Skeleton width="100%" height="0.5rem" borderRadius="var(--radius-full)" />
                <Skeleton width="60%" height="0.75rem" />
            </div>

            {/* Perks list */}
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                <Skeleton width="90%" height="1rem" />
                <Skeleton width="75%" height="1rem" />
                <Skeleton width="85%" height="1rem" />
            </div>
        </div>
    );
}
