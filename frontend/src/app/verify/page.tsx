"use client";

/**
 * Verify page — check the on-chain validity of a vaccination record.
 * Supports both on-chain verification (via Wagmi) and API fallback.
 */
import { useState, useEffect } from "react";
import { useReadContract } from "wagmi";
import { useSearchParams } from "next/navigation";
import { contractAddresses } from "@/config/wagmi";
import { MedBadgeSBTABI } from "@/config/contracts";
import QRCodeDisplay from "@/components/verify/QRCodeDisplay";
import styles from "./page.module.css";

export default function VerifyPage() {
    const searchParams = useSearchParams();
    const [tokenIdInput, setTokenIdInput] = useState("");
    const [queryTokenId, setQueryTokenId] = useState<bigint | null>(null);

    // Auto-populate from URL query param (?token=42) — supports QR code scanning
    useEffect(() => {
        const tokenParam = searchParams.get("token");
        if (tokenParam) {
            const parsed = parseInt(tokenParam, 10);
            if (!isNaN(parsed) && parsed >= 0) {
                setTokenIdInput(tokenParam);
                setQueryTokenId(BigInt(parsed));
            }
        }
    }, [searchParams]);

    // On-chain reads — only when queryTokenId is set
    const {
        data: isValid,
        isLoading: validLoading,
        error: validError,
    } = useReadContract({
        address: contractAddresses.medBadgeSBT,
        abi: MedBadgeSBTABI,
        functionName: "isRecordValid",
        args: queryTokenId !== null ? [queryTokenId] : undefined,
        query: { enabled: queryTokenId !== null },
    });

    const {
        data: recordData,
        isLoading: recordLoading,
    } = useReadContract({
        address: contractAddresses.medBadgeSBT,
        abi: MedBadgeSBTABI,
        functionName: "getRecord",
        args: queryTokenId !== null ? [queryTokenId] : undefined,
        query: { enabled: queryTokenId !== null },
    });

    const {
        data: ownerData,
    } = useReadContract({
        address: contractAddresses.medBadgeSBT,
        abi: MedBadgeSBTABI,
        functionName: "ownerOf",
        args: queryTokenId !== null ? [queryTokenId] : undefined,
        query: { enabled: queryTokenId !== null },
    });

    const handleVerify = (e: React.FormEvent) => {
        e.preventDefault();
        const parsed = parseInt(tokenIdInput, 10);
        if (!isNaN(parsed) && parsed >= 0) {
            setQueryTokenId(BigInt(parsed));
        }
    };

    const isLoading = validLoading || recordLoading;

    return (
        <div className={styles.page}>
            <div className="container">
                <div className={styles.wrapper}>
                    <div className={styles.header}>
                        <h1 className={styles.title}>Verify a Record</h1>
                        <p className={styles.description}>
                            Enter a token ID to verify a vaccination record directly on-chain.
                            No account needed — verification is public.
                        </p>
                    </div>

                    {/* Search Form */}
                    <form onSubmit={handleVerify} className={styles.form}>
                        <input
                            type="number"
                            className={`input ${styles.input}`}
                            placeholder="Enter Token ID (e.g. 1)"
                            value={tokenIdInput}
                            onChange={(e) => setTokenIdInput(e.target.value)}
                            min="0"
                        />
                        <button type="submit" className="btn btn-primary" disabled={!tokenIdInput || isLoading}>
                            {isLoading ? "Verifying..." : "Verify On-Chain"}
                        </button>
                    </form>

                    {/* Results */}
                    {queryTokenId !== null && !isLoading && (
                        <div className={styles.results}>
                            {validError ? (
                                <div className={styles.resultCard}>
                                    <span className={styles.resultIcon}>🔍</span>
                                    <h3>Record Not Found</h3>
                                    <p>Token #{queryTokenId.toString()} does not exist on-chain.</p>
                                </div>
                            ) : (
                                <div className={`glass-card ${styles.resultCard}`}>
                                    {/* Status Banner */}
                                    <div
                                        className={`${styles.statusBanner} ${isValid ? styles.statusValid : styles.statusInvalid
                                            }`}
                                    >
                                        <span className={styles.statusIcon}>{isValid ? "✅" : "❌"}</span>
                                        <span className={styles.statusText}>
                                            {isValid
                                                ? "This record is valid and active."
                                                : "This record is invalid or revoked."}
                                        </span>
                                    </div>

                                    {/* Record Details */}
                                    {recordData && (
                                        <div className={styles.recordDetails}>
                                            <div className={styles.detailRow}>
                                                <span className={styles.detailLabel}>Token ID</span>
                                                <span className={styles.detailValue}>#{queryTokenId.toString()}</span>
                                            </div>
                                            <div className={styles.detailRow}>
                                                <span className={styles.detailLabel}>Vaccine Type ID</span>
                                                <span className={styles.detailValue}>{Number(recordData[0])}</span>
                                            </div>
                                            <div className={styles.detailRow}>
                                                <span className={styles.detailLabel}>Dose</span>
                                                <span className={styles.detailValue}>{Number(recordData[1])}</span>
                                            </div>
                                            <div className={styles.detailRow}>
                                                <span className={styles.detailLabel}>Vaccination Date</span>
                                                <span className={styles.detailValue}>
                                                    {new Date(Number(recordData[2]) * 1000).toLocaleDateString("en-US", {
                                                        year: "numeric",
                                                        month: "long",
                                                        day: "numeric",
                                                    })}
                                                </span>
                                            </div>
                                            {Number(recordData[3]) > 0 && (
                                                <div className={styles.detailRow}>
                                                    <span className={styles.detailLabel}>Expires</span>
                                                    <span className={styles.detailValue}>
                                                        {new Date(Number(recordData[3]) * 1000).toLocaleDateString("en-US")}
                                                    </span>
                                                </div>
                                            )}
                                            <div className={styles.detailRow}>
                                                <span className={styles.detailLabel}>Registrar</span>
                                                <span className={`${styles.detailValue} ${styles.addressValue}`}>
                                                    {recordData[4]}
                                                </span>
                                            </div>
                                            {ownerData && (
                                                <div className={styles.detailRow}>
                                                    <span className={styles.detailLabel}>Owner</span>
                                                    <span className={`${styles.detailValue} ${styles.addressValue}`}>
                                                        {ownerData}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* QR Code for sharing verification */}
                                    <div style={{ marginTop: "var(--space-6)", paddingTop: "var(--space-4)", borderTop: "1px solid var(--surface-glass-border)" }}>
                                        <QRCodeDisplay tokenId={queryTokenId.toString()} size={160} />
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Loading state */}
                    {isLoading && (
                        <div className={styles.loadingState}>
                            <div className={styles.spinner} />
                            <p>Querying the blockchain...</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
