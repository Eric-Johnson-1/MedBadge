"use client";

/**
 * RecordCard — displays a single vaccination record in a glassmorphic card.
 * Shows vaccine name, dose, date, expiration, status, and revocation reason.
 */
import type { VaccinationRecordDTO } from "@/lib/api";
import styles from "./RecordCard.module.css";

interface RecordCardProps {
    record: VaccinationRecordDTO;
}

export function RecordCard({ record }: RecordCardProps) {
    const date = new Date(record.timestamp * 1000).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });

    const { isExpired } = record;

    const statusClass =
        record.status === "Revoked"
            ? "badge-revoked"
            : isExpired
                ? "badge-expired"
                : "badge-active";

    const statusText =
        record.status === "Revoked"
            ? "Revoked"
            : isExpired
                ? "Expired"
                : "Active";

    return (
        <div className={`glass-card ${styles.recordCard}`}>
            <div className={styles.recordHeader}>
                <span className={`badge ${statusClass}`}>{statusText}</span>
                <span className={styles.tokenId}>#{record.tokenId}</span>
            </div>

            <div className={styles.recordBody}>
                <div className={styles.recordDetail}>
                    <span className={styles.recordLabel}>Vaccine</span>
                    <span className={styles.recordValue}>
                        {record.vaccineName ?? `Type #${record.vaccineTypeId}`}
                    </span>
                </div>
                <div className={styles.recordDetail}>
                    <span className={styles.recordLabel}>Dose</span>
                    <span className={styles.recordValue}>{record.dose}</span>
                </div>
                <div className={styles.recordDetail}>
                    <span className={styles.recordLabel}>Vaccinated</span>
                    <span className={styles.recordValue}>{date}</span>
                </div>
                {record.expirationTimestamp > 0 && (
                    <div className={styles.recordDetail}>
                        <span className={styles.recordLabel}>Expires</span>
                        <span className={styles.recordValue}>
                            {new Date(record.expirationTimestamp * 1000).toLocaleDateString("en-US")}
                        </span>
                    </div>
                )}
            </div>

            {record.status === "Revoked" && record.revocationReason && (
                <div className={styles.revocationReason}>
                    <strong>Revocation Reason:</strong> {record.revocationReason}
                </div>
            )}
        </div>
    );
}
