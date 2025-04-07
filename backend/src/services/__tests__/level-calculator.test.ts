/**
 * Unit tests for the level calculator service.
 *
 * Tests the core weighted level model:
 *   totalPoints = Σ (dosesCompleted / maxDoses) × 100 + fullImmunizationBonuses
 *
 * Levels: Bronze (0), Silver (200), Gold (500), Platinum (800), Diamond (1200)
 */
import { describe, it, expect, beforeEach } from "bun:test";
import { calculateUserLevel } from "../level-calculator";
import { RecordStatus } from "../../types";
import type { VaccinationRecord, VaccineType } from "../../types";
import type { Address } from "viem";

// ── Test Helpers ───────────────────────────────────────────────────────────────

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as Address;
const REGISTRAR_ADDRESS = "0x0000000000000000000000000000000000000001" as Address;
const OWNER_ADDRESS = "0x0000000000000000000000000000000000000002" as Address;

/** Create a minimal VaccinationRecord for testing */
function createRecord(
    overrides: Partial<VaccinationRecord> & { vaccineTypeId: number; dose: number },
): VaccinationRecord {
    return {
        tokenId: BigInt(overrides.tokenId ?? 0),
        vaccineTypeId: overrides.vaccineTypeId,
        dose: overrides.dose,
        timestamp: overrides.timestamp ?? Math.floor(Date.now() / 1000) - 3600,
        expirationTimestamp: overrides.expirationTimestamp ?? 0,
        registrar: overrides.registrar ?? REGISTRAR_ADDRESS,
        owner: overrides.owner ?? OWNER_ADDRESS,
        status: overrides.status ?? RecordStatus.Active,
        metadataURI: overrides.metadataURI ?? "ipfs://test",
    };
}

/** Create a minimal VaccineType for testing */
function createVaccine(
    overrides: Partial<VaccineType> & { id: number; maxDoses: number },
): VaccineType {
    return {
        id: overrides.id,
        name: overrides.name ?? `Vaccine-${overrides.id}`,
        fullName: overrides.fullName ?? `Full Vaccine Name ${overrides.id}`,
        maxDoses: overrides.maxDoses,
        requiresBooster: overrides.requiresBooster ?? false,
        active: overrides.active ?? true,
    };
}

// ── Tests ──────────────────────────────────────────────────────────────────────

describe("calculateUserLevel", () => {
    // ── Basic Cases ──────────────────────────────────────────────────────

    it("should return Bronze with 0 points for empty records", () => {
        const vaccines = [createVaccine({ id: 0, maxDoses: 3 })];
        const result = calculateUserLevel([], vaccines);

        expect(result.level).toBe(1);
        expect(result.levelName).toBe("Bronze");
        expect(result.points).toBe(0);
        expect(result.discount).toBe(0);
    });

    it("should return Bronze with 0 points when no vaccines are registered", () => {
        const result = calculateUserLevel([], []);

        expect(result.level).toBe(1);
        expect(result.levelName).toBe("Bronze");
        expect(result.points).toBe(0);
    });

    // ── Single Vaccine Points Calculation ────────────────────────────────

    it("should calculate correct points for partial completion (1 of 3 doses)", () => {
        const vaccines = [createVaccine({ id: 0, maxDoses: 3 })];
        const records = [createRecord({ vaccineTypeId: 0, dose: 1 })];

        const result = calculateUserLevel(records, vaccines);

        // (1/3) * 100 = 33.33... → rounded to 33
        expect(result.points).toBe(33);
        expect(result.level).toBe(1); // Bronze
    });

    it("should calculate correct points for full completion (3 of 3 doses)", () => {
        const vaccines = [createVaccine({ id: 0, maxDoses: 3 })];
        const records = [
            createRecord({ vaccineTypeId: 0, dose: 1, tokenId: BigInt(0) }),
            createRecord({ vaccineTypeId: 0, dose: 2, tokenId: BigInt(1) }),
            createRecord({ vaccineTypeId: 0, dose: 3, tokenId: BigInt(2) }),
        ];

        const result = calculateUserLevel(records, vaccines);

        // (3/3) * 100 + 50 (bonus) = 150
        expect(result.points).toBe(150);
        expect(result.level).toBe(1); // Still Bronze (< 200)
    });

    // ── Full Immunization Bonus ──────────────────────────────────────────

    it("should award +50 bonus for completing all doses", () => {
        const vaccines = [createVaccine({ id: 0, maxDoses: 1 })];
        const records = [createRecord({ vaccineTypeId: 0, dose: 1 })];

        const result = calculateUserLevel(records, vaccines);

        // (1/1) * 100 + 50 (bonus) = 150
        expect(result.points).toBe(150);
        expect(result.vaccineProgress[0]!.isComplete).toBe(true);
    });

    it("should NOT award bonus for incomplete vaccination", () => {
        const vaccines = [createVaccine({ id: 0, maxDoses: 2 })];
        const records = [createRecord({ vaccineTypeId: 0, dose: 1 })];

        const result = calculateUserLevel(records, vaccines);

        // (1/2) * 100 = 50, no bonus
        expect(result.points).toBe(50);
        expect(result.vaccineProgress[0]!.isComplete).toBe(false);
    });

    // ── Level Threshold Tests ────────────────────────────────────────────

    it("should reach Silver at 200 points", () => {
        // 2 vaccines, both fully completed: 2 × (100 + 50) = 300 → Silver
        const vaccines = [
            createVaccine({ id: 0, maxDoses: 1 }),
            createVaccine({ id: 1, maxDoses: 1 }),
        ];
        const records = [
            createRecord({ vaccineTypeId: 0, dose: 1, tokenId: BigInt(0) }),
            createRecord({ vaccineTypeId: 1, dose: 1, tokenId: BigInt(1) }),
        ];

        const result = calculateUserLevel(records, vaccines);

        expect(result.points).toBe(300);
        expect(result.level).toBe(2);
        expect(result.levelName).toBe("Silver");
        expect(result.discount).toBe(5);
    });

    it("should reach Diamond at 1200+ points", () => {
        // 8 single-dose vaccines fully completed: 8 × 150 = 1200 → Diamond
        const vaccines = Array.from({ length: 8 }, (_, i) =>
            createVaccine({ id: i, maxDoses: 1 }),
        );
        const records = vaccines.map((v, i) =>
            createRecord({ vaccineTypeId: v.id, dose: 1, tokenId: BigInt(i) }),
        );

        const result = calculateUserLevel(records, vaccines);

        expect(result.points).toBe(1200);
        expect(result.level).toBe(5);
        expect(result.levelName).toBe("Diamond");
        expect(result.discount).toBe(20);
    });

    // ── Filtering Rules ──────────────────────────────────────────────────

    it("should exclude revoked records from points calculation", () => {
        const vaccines = [createVaccine({ id: 0, maxDoses: 2 })];
        const records = [
            createRecord({ vaccineTypeId: 0, dose: 1, status: RecordStatus.Active, tokenId: BigInt(0) }),
            createRecord({ vaccineTypeId: 0, dose: 2, status: RecordStatus.Revoked, tokenId: BigInt(1) }),
        ];

        const result = calculateUserLevel(records, vaccines);

        // Only dose 1 counted: (1/2) * 100 = 50
        expect(result.points).toBe(50);
    });

    it("should exclude expired records from points calculation", () => {
        const now = Math.floor(Date.now() / 1000);
        const vaccines = [createVaccine({ id: 0, maxDoses: 2 })];
        const records = [
            createRecord({
                vaccineTypeId: 0,
                dose: 1,
                expirationTimestamp: now + 86400, // Not expired
                tokenId: BigInt(0),
            }),
            createRecord({
                vaccineTypeId: 0,
                dose: 2,
                expirationTimestamp: now - 86400, // Expired yesterday
                tokenId: BigInt(1),
            }),
        ];

        const result = calculateUserLevel(records, vaccines);

        // Only dose 1 counted: (1/2) * 100 = 50
        expect(result.points).toBe(50);
    });

    it("should skip inactive vaccine types in progress calculation", () => {
        const vaccines = [
            createVaccine({ id: 0, maxDoses: 1, active: true }),
            createVaccine({ id: 1, maxDoses: 1, active: false }),
        ];
        const records = [
            createRecord({ vaccineTypeId: 0, dose: 1, tokenId: BigInt(0) }),
            createRecord({ vaccineTypeId: 1, dose: 1, tokenId: BigInt(1) }),
        ];

        const result = calculateUserLevel(records, vaccines);

        // Only active vaccine counted: 100 + 50 = 150
        expect(result.points).toBe(150);
        // Only 1 vaccine in progress (inactive excluded)
        expect(result.vaccineProgress.length).toBe(1);
    });

    // ── Deduplication ────────────────────────────────────────────────────

    it("should deduplicate same dose number (Set-based tracking)", () => {
        const vaccines = [createVaccine({ id: 0, maxDoses: 3 })];
        const records = [
            createRecord({ vaccineTypeId: 0, dose: 1, tokenId: BigInt(0) }),
            createRecord({ vaccineTypeId: 0, dose: 1, tokenId: BigInt(1) }), // Duplicate dose 1
            createRecord({ vaccineTypeId: 0, dose: 2, tokenId: BigInt(2) }),
        ];

        const result = calculateUserLevel(records, vaccines);

        // Unique doses: {1, 2} → (2/3) * 100 = 66.66... → 67
        expect(result.points).toBe(67);
        expect(result.vaccineProgress[0]!.dosesCompleted).toBe(2);
    });

    // ── Edge Cases ───────────────────────────────────────────────────────

    it("should handle vaccine with maxDoses = 0 without division by zero", () => {
        const vaccines = [createVaccine({ id: 0, maxDoses: 0 })];
        const records = [createRecord({ vaccineTypeId: 0, dose: 1 })];

        // Should not throw
        const result = calculateUserLevel(records, vaccines);

        // maxDoses = 0 → 0 points, isComplete = true (0 >= 0)
        expect(result.points).toBe(50); // bonus for isComplete
    });

    it("should correctly report records with expirationTimestamp = 0 as non-expiring", () => {
        const vaccines = [createVaccine({ id: 0, maxDoses: 1 })];
        const records = [
            createRecord({ vaccineTypeId: 0, dose: 1, expirationTimestamp: 0 }),
        ];

        const result = calculateUserLevel(records, vaccines);

        // Non-expiring record should be counted
        expect(result.points).toBe(150); // 100 + 50 bonus
    });

    // ── Progress Reporting ───────────────────────────────────────────────

    it("should correctly calculate progressPercent toward next level", () => {
        // Silver starts at 200, Gold at 500 → range = 300
        // 350 points → (350 - 200) / (500 - 200) * 100 = 50%
        const vaccines = Array.from({ length: 3 }, (_, i) =>
            createVaccine({ id: i, maxDoses: 1 }),
        );
        const records = vaccines.map((v, i) =>
            createRecord({ vaccineTypeId: v.id, dose: 1, tokenId: BigInt(i) }),
        );

        const result = calculateUserLevel(records, vaccines);

        // 3 × 150 = 450 → Silver (200-500)
        expect(result.points).toBe(450);
        expect(result.progress.currentLevel).toBe(2); // Silver
        expect(result.progress.nextLevel).toBe(3);     // Gold
        expect(result.progress.progressPercent).toBe(83); // (450-200)/(500-200)*100
    });

    it("should report 100% progress at max level (Diamond)", () => {
        const vaccines = Array.from({ length: 9 }, (_, i) =>
            createVaccine({ id: i, maxDoses: 1 }),
        );
        const records = vaccines.map((v, i) =>
            createRecord({ vaccineTypeId: v.id, dose: 1, tokenId: BigInt(i) }),
        );

        const result = calculateUserLevel(records, vaccines);

        // 9 × 150 = 1350 → Diamond
        expect(result.points).toBe(1350);
        expect(result.progress.currentLevel).toBe(5);
        expect(result.progress.nextLevel).toBeNull();
        expect(result.progress.progressPercent).toBe(100);
    });

    // ── Vaccine Progress Detail ──────────────────────────────────────────

    it("should correctly populate vaccineProgress for each active vaccine", () => {
        const vaccines = [
            createVaccine({ id: 0, maxDoses: 3, name: "DTaP" }),
            createVaccine({ id: 1, maxDoses: 2, name: "MMR" }),
        ];
        const records = [
            createRecord({ vaccineTypeId: 0, dose: 1, tokenId: BigInt(0) }),
            createRecord({ vaccineTypeId: 0, dose: 2, tokenId: BigInt(1) }),
            createRecord({ vaccineTypeId: 1, dose: 1, tokenId: BigInt(2) }),
        ];

        const result = calculateUserLevel(records, vaccines);

        const dtapProgress = result.vaccineProgress.find((p) => p.vaccineName === "DTaP")!;
        expect(dtapProgress.dosesCompleted).toBe(2);
        expect(dtapProgress.maxDoses).toBe(3);
        expect(dtapProgress.completionPercent).toBe(66.67);
        expect(dtapProgress.isComplete).toBe(false);

        const mmrProgress = result.vaccineProgress.find((p) => p.vaccineName === "MMR")!;
        expect(mmrProgress.dosesCompleted).toBe(1);
        expect(mmrProgress.maxDoses).toBe(2);
        expect(mmrProgress.completionPercent).toBe(50);
        expect(mmrProgress.isComplete).toBe(false);
    });
});
