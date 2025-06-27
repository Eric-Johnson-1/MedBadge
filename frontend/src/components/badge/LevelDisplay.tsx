"use client";

/**
 * LevelDisplay — shows the user's vaccination level with progress bar.
 * Displays level name, emoji, points, discount, and progress toward next level.
 */
import type { UserLevelDTO } from "@/lib/api";
import styles from "./LevelDisplay.module.css";

interface LevelDisplayProps {
    level: UserLevelDTO;
}

/** Level emoji mapping */
const LEVEL_EMOJIS: Record<string, string> = {
    Bronze: "🥉",
    Silver: "🥈",
    Gold: "🥇",
    Platinum: "💎",
    Diamond: "👑",
};

export function LevelDisplay({ level }: LevelDisplayProps) {
    return (
        <div className={`glass-card ${styles.levelCard}`}>
            <div className={styles.levelHeader}>
                <div className={styles.levelInfo}>
                    <span className={styles.levelEmoji}>{LEVEL_EMOJIS[level.levelName] || "🛡️"}</span>
                    <div>
                        <h3 className={styles.levelName}>{level.levelName}</h3>
                        <p className={styles.levelPoints}>
                            {level.points} points · {level.discount}% discount
                        </p>
                    </div>
                </div>
                <span className="badge badge-level">Level {level.level}</span>
            </div>

            {/* Progress bar */}
            <div className={styles.progressSection}>
                {level.progress.nextLevelName ? (
                    <>
                        <div className={styles.progressLabels}>
                            <span>{level.progress.currentLevelName}</span>
                            <span>{level.progress.nextLevelName}</span>
                        </div>
                        <div className="progress-bar">
                            <div
                                className="progress-bar-fill"
                                style={{ width: `${level.progress.progressPercent}%` }}
                            />
                        </div>
                        <p className={styles.progressText}>
                            {level.progress.progressPercent}% to {level.progress.nextLevelName}
                        </p>
                    </>
                ) : (
                    <p className={styles.maxLevel}>🎉 Maximum Level Reached!</p>
                )}
            </div>
        </div>
    );
}
