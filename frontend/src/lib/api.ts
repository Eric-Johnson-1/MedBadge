/**
 * API client — typed fetch wrapper for the MedBadge backend.
 */
import { API_BASE_URL } from "@/config/wagmi";

/** Generic API response shape */
interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    timestamp: number;
}

/**
 * Fetch from the MedBadge API with automatic error handling.
 */
async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options?.headers,
        },
    });

    const json = (await response.json()) as ApiResponse<T>;

    if (!json.success || !json.data) {
        throw new Error(json.error || "API request failed");
    }

    return json.data;
}

/** Vaccination record from API */
export interface VaccinationRecordDTO {
    tokenId: string;
    vaccineTypeId: number;
    /** Human-readable vaccine name (e.g. "MMR", "COVID-19 mRNA") — enriched by API */
    vaccineName?: string;
    dose: number;
    timestamp: number;
    expirationTimestamp: number;
    registrar: string;
    owner: string;
    status: "Active" | "Revoked";
    revocationReason?: string;
    metadataURI: string;
    /** Pre-computed expiration flag — computed at fetch time, outside React render */
    isExpired: boolean;
}

/** User level from API */
export interface UserLevelDTO {
    address: string;
    level: number;
    levelName: string;
    points: number;
    discount: number;
    progress: {
        currentLevel: number;
        nextLevel: number | null;
        currentLevelName: string;
        nextLevelName: string | null;
        pointsForCurrentLevel: number;
        pointsForNextLevel: number | null;
        progressPercent: number;
    };
    vaccineProgress: Array<{
        vaccineTypeId: number;
        vaccineName: string;
        dosesCompleted: number;
        maxDoses: number;
        completionPercent: number;
        isComplete: boolean;
    }>;
}

/** System stats from API */
export interface SystemStatsDTO {
    totalRecords: number;
    totalUsers: number;
    totalInstitutions: number;
    totalVaccineTypes: number;
}

// ─── API Functions ───────────────────────────────────────────────────

export async function fetchUserRecords(
    address: string,
    status: "all" | "active" | "revoked" = "all",
): Promise<{ records: VaccinationRecordDTO[]; total: number }> {
    const data = await apiFetch<{ records: Omit<VaccinationRecordDTO, "isExpired">[]; total: number }>(
        `/api/v1/user/${address}/records?status=${status}&limit=100&offset=0`,
    );

    // Pre-compute isExpired outside React render to satisfy purity rules
    const now = Date.now();
    return {
        ...data,
        records: data.records.map((r) => ({
            ...r,
            isExpired: r.expirationTimestamp > 0 && r.expirationTimestamp * 1000 < now,
        })),
    };
}

export async function fetchUserLevel(address: string): Promise<UserLevelDTO> {
    return apiFetch(`/api/v1/user/${address}/level`);
}

export async function fetchSystemStats(): Promise<SystemStatsDTO> {
    return apiFetch("/api/v1/stats");
}

export async function fetchRecordByTokenId(
    tokenId: string,
): Promise<VaccinationRecordDTO & { isValid: boolean }> {
    return apiFetch(`/api/v1/records/${tokenId}`);
}
