"use client";

/**
 * Records page — displays the connected user's vaccination records and level progress.
 * Uses extracted RecordCard and LevelDisplay components for reusability.
 */
import { useAccount } from "wagmi";
import { useQuery } from "@tanstack/react-query";
import { ConnectKitButton } from "connectkit";
import { fetchUserRecords, fetchUserLevel } from "@/lib/api";
import { RecordCard } from "@/components/records/RecordCard";
import { LevelDisplay } from "@/components/badge/LevelDisplay";
import styles from "./page.module.css";

export default function RecordsPage() {
    const { address, isConnected } = useAccount();

    const {
        data: recordsData,
        isLoading: recordsLoading,
        error: recordsError,
    } = useQuery({
        queryKey: ["records", address],
        queryFn: () => fetchUserRecords(address!),
        enabled: !!address,
    });

    const {
        data: levelData,
        isLoading: levelLoading,
    } = useQuery({
        queryKey: ["level", address],
        queryFn: () => fetchUserLevel(address!),
        enabled: !!address,
    });

    // Not connected state
    if (!isConnected) {
        return (
            <div className={styles.page}>
                <div className={styles.emptyState}>
                    <span className={styles.emptyIcon}>🔗</span>
                    <h2>Connect Your Wallet</h2>
                    <p>Connect your wallet to view your vaccination records.</p>
                    <ConnectKitButton />
                </div>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            <div className="container">
                <h1 className={styles.title}>My Vaccination Records</h1>

                {/* ═══ Level Progress ═══ */}
                <section className={styles.levelSection}>
                    {levelLoading ? (
                        <div className={`glass-card ${styles.levelCard}`}>
                            <div className="skeleton" style={{ width: "60%", height: 24 }} />
                            <div className="skeleton" style={{ width: "100%", height: 8, marginTop: 12 }} />
                        </div>
                    ) : levelData ? (
                        <LevelDisplay level={levelData} />
                    ) : null}
                </section>

                {/* ═══ Records Grid ═══ */}
                <section className={styles.recordsSection}>
                    {recordsLoading ? (
                        <div className="grid-2">
                            {[1, 2, 3, 4].map((i) => (
                                <div key={i} className="glass-card">
                                    <div className="skeleton" style={{ width: "40%", height: 20, marginBottom: 8 }} />
                                    <div className="skeleton" style={{ width: "70%", height: 16, marginBottom: 8 }} />
                                    <div className="skeleton" style={{ width: "50%", height: 16 }} />
                                </div>
                            ))}
                        </div>
                    ) : recordsError ? (
                        <div className={styles.emptyState}>
                            <span className={styles.emptyIcon}>⚠️</span>
                            <h3>Failed to load records</h3>
                            <p>{recordsError.message}</p>
                        </div>
                    ) : recordsData && recordsData.records.length > 0 ? (
                        <div className="grid-2">
                            {recordsData.records.map((record) => (
                                <RecordCard key={record.tokenId} record={record} />
                            ))}
                        </div>
                    ) : (
                        <div className={styles.emptyState}>
                            <span className={styles.emptyIcon}>📋</span>
                            <h3>No Records Found</h3>
                            <p>No vaccination records found for your wallet.</p>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
