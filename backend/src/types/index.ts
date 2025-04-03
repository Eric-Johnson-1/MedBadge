/**
 * Shared type definitions for the MedBadge backend API.
 */
import type { Address } from "viem";

/** On-chain vaccination record (mirroring Solidity struct) */
export interface VaccinationRecord {
    tokenId: bigint;
    vaccineTypeId: number;
    dose: number;
    timestamp: number;
    expirationTimestamp: number;
    registrar: Address;
    owner: Address;
    status: RecordStatus;
    revocationReason?: string;
    metadataURI: string;
}

/** Record status enum (mirroring Solidity) */
export enum RecordStatus {
    Active = 0,
    Revoked = 1,
}

/** Vaccine type data (mirroring Solidity struct) */
export interface VaccineType {
    id: number;
    name: string;
    fullName: string;
    maxDoses: number;
    requiresBooster: boolean;
    active: boolean;
}

/** Institution data */
export interface Institution {
    id: number;
    name: string;
    admin: Address;
    active: boolean;
    registrarCount: number;
}

/** User level information */
export interface UserLevel {
    level: number;
    levelName: string;
    points: number;
    discount: number;
    progress: LevelProgress;
    vaccineProgress: VaccineProgress[];
}

/** Progress toward next level */
export interface LevelProgress {
    currentLevel: number;
    nextLevel: number | null;
    currentLevelName: string;
    nextLevelName: string | null;
    pointsForCurrentLevel: number;
    pointsForNextLevel: number | null;
    progressPercent: number;
}

/** Per-vaccine completion progress */
export interface VaccineProgress {
    vaccineTypeId: number;
    vaccineName: string;
    dosesCompleted: number;
    maxDoses: number;
    completionPercent: number;
    isComplete: boolean;
}

/** NFT metadata JSON (OpenSea compatible) */
export interface NFTMetadata {
    name: string;
    description: string;
    image: string;
    external_url: string;
    attributes: MetadataAttribute[];
}

/** Individual metadata attribute */
export interface MetadataAttribute {
    trait_type: string;
    value: string | number;
    display_type?: "date" | "number";
}

/** API response envelope */
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    timestamp: number;
}

/** Badge rendering options */
export interface BadgeRenderOptions {
    lang: string;
    format: "svg" | "png" | "webp";
    size: 256 | 512 | 1024;
}

/** System health status */
export interface HealthStatus {
    status: "healthy" | "degraded" | "unhealthy";
    dependencies: {
        rpc: "ok" | "error";
        ipfs: "ok" | "error";
        redis: "ok" | "error";
        graph: "ok" | "error";
    };
    version: string;
    uptime: number;
}

/** System statistics */
export interface SystemStats {
    totalRecords: number;
    totalUsers: number;
    totalInstitutions: number;
    totalVaccineTypes: number;
}
