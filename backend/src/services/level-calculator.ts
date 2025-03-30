/**
 * User level calculator — implements the weighted level model from the project specification.
 *
 * Formula:
 *   totalPoints = Σ (dosesCompleted / maxDoses) × 100 + fullImmunizationBonuses
 *
 * Levels:
 *   Bronze (1):   0 ≤ points < 200
 *   Silver (2):   200 ≤ points < 500
 *   Gold (3):     500 ≤ points < 800
 *   Platinum (4): 800 ≤ points < 1200
 *   Diamond (5):  points ≥ 1200
 *
 * Rules:
 *   - Revoked records are NOT counted
 *   - Expired records are NOT counted
 *   - Completing all doses of a vaccine type earns +50 bonus points
 */
import {
    LEVEL_THRESHOLDS,
    FULL_IMMUNIZATION_BONUS,
    POINTS_PER_VACCINE,
} from "../config/constants";
import type { UserLevel, LevelProgress, VaccineProgress, VaccinationRecord, VaccineType } from "../types";
import { RecordStatus } from "../types";

/**
 * Calculate a user's level based on their vaccination records and vaccine registry.
 *
 * @param records - All of the user's vaccination records (including revoked/expired)
 * @param vaccineTypes - All registered vaccine types (for maxDoses reference)
 * @returns Full level information including per-vaccine progress
 */
export function calculateUserLevel(
    records: VaccinationRecord[],
    vaccineTypes: VaccineType[],
): UserLevel {
    const now = Math.floor(Date.now() / 1000);

    // Filter out revoked and expired records
    const validRecords = records.filter((r) => {
        if (r.status === RecordStatus.Revoked) return false;
        if (r.expirationTimestamp > 0 && r.expirationTimestamp < now) return false;
        return true;
    });

    // Group valid records by vaccine type, tracking unique doses
    const dosesByVaccine = new Map<number, Set<number>>();
    for (const record of validRecords) {
        if (!dosesByVaccine.has(record.vaccineTypeId)) {
            dosesByVaccine.set(record.vaccineTypeId, new Set());
        }
        dosesByVaccine.get(record.vaccineTypeId)!.add(record.dose);
    }

    // Calculate per-vaccine progress and total points
    let totalPoints = 0;
    const vaccineProgress: VaccineProgress[] = [];

    for (const vaccine of vaccineTypes) {
        if (!vaccine.active) continue;

        const completedDoses = dosesByVaccine.get(vaccine.id)?.size ?? 0;
        const completionPercent = vaccine.maxDoses > 0 ? (completedDoses / vaccine.maxDoses) * 100 : 0;
        const isComplete = completedDoses >= vaccine.maxDoses;

        // Points: (completedDoses / maxDoses) * 100
        const vaccinePoints = vaccine.maxDoses > 0
            ? (completedDoses / vaccine.maxDoses) * POINTS_PER_VACCINE
            : 0;

        // Full immunization bonus
        const bonus = isComplete ? FULL_IMMUNIZATION_BONUS : 0;

        totalPoints += vaccinePoints + bonus;

        vaccineProgress.push({
            vaccineTypeId: vaccine.id,
            vaccineName: vaccine.name,
            dosesCompleted: completedDoses,
            maxDoses: vaccine.maxDoses,
            completionPercent: Math.round(completionPercent * 100) / 100,
            isComplete,
        });
    }

    totalPoints = Math.round(totalPoints);

    // Determine current level (union type to handle const assertion literal types)
    type LevelThreshold = (typeof LEVEL_THRESHOLDS)[number];
    let currentLevel: LevelThreshold = LEVEL_THRESHOLDS[0];
    for (const threshold of LEVEL_THRESHOLDS) {
        if (totalPoints >= threshold.minPoints) {
            currentLevel = threshold;
        }
    }

    // Determine next level
    const currentIndex = LEVEL_THRESHOLDS.findIndex((t) => t.level === currentLevel.level);
    const nextLevel = currentIndex < LEVEL_THRESHOLDS.length - 1
        ? LEVEL_THRESHOLDS[currentIndex + 1]!
        : null;

    // Calculate progress toward next level
    const progress: LevelProgress = {
        currentLevel: currentLevel.level,
        nextLevel: nextLevel?.level ?? null,
        currentLevelName: currentLevel.name,
        nextLevelName: nextLevel?.name ?? null,
        pointsForCurrentLevel: currentLevel.minPoints,
        pointsForNextLevel: nextLevel?.minPoints ?? null,
        progressPercent: nextLevel
            ? Math.round(
                ((totalPoints - currentLevel.minPoints) /
                    (nextLevel.minPoints - currentLevel.minPoints)) *
                100,
            )
            : 100, // Max level reached
    };

    return {
        level: currentLevel.level,
        levelName: currentLevel.name,
        points: totalPoints,
        discount: currentLevel.discount,
        progress,
        vaccineProgress,
    };
}
