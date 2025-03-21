/**
 * System-wide constants for the MedBadge backend.
 */

/** Level thresholds for the weighted level model */
export const LEVEL_THRESHOLDS = [
    { level: 1, name: "Bronze", minPoints: 0, discount: 0 },
    { level: 2, name: "Silver", minPoints: 200, discount: 5 },
    { level: 3, name: "Gold", minPoints: 500, discount: 10 },
    { level: 4, name: "Platinum", minPoints: 800, discount: 15 },
    { level: 5, name: "Diamond", minPoints: 1200, discount: 20 },
] as const;

/** Bonus points for completing all doses of a vaccine type */
export const FULL_IMMUNIZATION_BONUS = 50;

/** Points per vaccine type = (doses / maxDoses) * POINTS_PER_VACCINE */
export const POINTS_PER_VACCINE = 100;

/** Cache TTL values (seconds) */
export const CACHE_TTL = {
    USER_RECORDS: 60,
    USER_LEVEL: 300,
    VACCINE_LIST: 3600,
    INSTITUTION_INFO: 3600,
    BADGE_IMAGE: 86400,
    STATS: 300,
} as const;

/** Rate limiting configuration */
export const RATE_LIMITS = {
    PUBLIC: { limit: 100, window: "1m" as const },
    AUTHENTICATED: { limit: 30, window: "1m" as const },
    SENSITIVE: { limit: 10, window: "1m" as const },
    BADGE: { limit: 1000, window: "1m" as const },
} as const;

/** Time-locked QR code validity (seconds) */
export const QR_CODE_VALIDITY_SECONDS = 300; // 5 minutes

/** Maximum request body size (bytes) */
export const MAX_REQUEST_BODY_SIZE = 1_048_576; // 1 MB

/** Signature message templates */
export const SIGNATURE_MESSAGES = {
    API_REQUEST: "MedBadge API Request",
    ENCRYPTION_KEY: "MedBadge Encryption Key Derivation",
} as const;
