"use client";

/**
 * Home page — Hero section, features showcase, and live stats.
 */
import { ConnectKitButton } from "connectkit";
import { useAccount } from "wagmi";
import Link from "next/link";
import styles from "./page.module.css";

export default function HomePage() {
  const { isConnected } = useAccount();

  return (
    <div className={styles.page}>
      {/* ═══ Hero Section ═══ */}
      <section className={styles.hero}>
        <div className={styles.heroGlow} />
        <div className={styles.heroContent}>
          <span className={styles.heroBadge}>🔬 Built on Base · ERC-5192</span>
          <h1 className={styles.heroTitle}>
            Your Health,
            <br />
            <span className={styles.heroGradient}>On-Chain.</span>
          </h1>
          <p className={styles.heroSubtitle}>
            MedBadge transforms vaccination records into tamper-proof Soulbound
            Tokens, giving you verifiable ownership of your health data.
          </p>
          <div className={styles.heroActions}>
            {isConnected ? (
              <Link href="/records" className="btn btn-primary btn-lg">
                View My Records →
              </Link>
            ) : (
              <ConnectKitButton.Custom>
                {({ show }) => (
                  <button onClick={show} className="btn btn-primary btn-lg">
                    Connect Wallet
                  </button>
                )}
              </ConnectKitButton.Custom>
            )}
            <Link href="/verify" className="btn btn-secondary btn-lg">
              Verify a Record
            </Link>
          </div>
        </div>

        {/* Floating badge preview */}
        <div className={styles.heroVisual}>
          <div className={styles.badgePreview}>
            <div className={styles.badgeInner}>
              <span className={styles.badgeEmoji}>🛡️</span>
              <strong>MEDBADGE</strong>
              <span className={styles.badgeVaccine}>COVID-19</span>
              <span className={styles.badgeDose}>Dose 2 of 2</span>
              <span className={styles.badgeStatus}>✓ VERIFIED</span>
            </div>
          </div>
        </div>
      </section>

}
