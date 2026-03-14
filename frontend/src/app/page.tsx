"use client";

/**
 * Home page — Hero section, features showcase, and live stats.
 */
import { ConnectKitButton } from "connectkit";
import { useAccount } from "wagmi";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import FontSizeControl from "@/components/FontSizeControl";
import HighContrastToggle from "@/components/HighContrastToggle";
import styles from "./page.module.css";

export default function HomePage() {
  const { isConnected } = useAccount();

  return (
    <div className={styles.page}>
      {/* ═══ Accessibility Controls — fixed to top-right ═══ */}
      <div style={{ position: "fixed", top: "1rem", right: "1rem", zIndex: 100, display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <FontSizeControl />
        <HighContrastToggle />
        <ThemeToggle />
      </div>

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

      {/* ═══ Features Grid ═══ */}
      <section className={`${styles.section} container`}>
        <h2 className={styles.sectionTitle}>Why MedBadge?</h2>
        <div className="grid-2">
          <div className={`glass-card ${styles.featureCard}`}>
            <span className={styles.featureIcon}>🔒</span>
            <h3>Soulbound & Immutable</h3>
            <p>
              Non-transferable tokens permanently bound to your identity. No one
              can fake, steal, or modify your vaccination history.
            </p>
          </div>
          <div className={`glass-card ${styles.featureCard}`}>
            <span className={styles.featureIcon}>🔑</span>
            <h3>Self-Sovereign Data</h3>
            <p>
              Your sensitive health data is encrypted with your wallet key. Only
              you can grant access — true data ownership.
            </p>
          </div>
          <div className={`glass-card ${styles.featureCard}`}>
            <span className={styles.featureIcon}>🎨</span>
            <h3>Dynamic Visual Badges</h3>
            <p>
              Beautiful, auto-updating badges that change daily. Prove your
              vaccination status with a quick visual check.
            </p>
          </div>
          <div className={`glass-card ${styles.featureCard}`}>
            <span className={styles.featureIcon}>🇪🇺</span>
            <h3>GDPR Compliant</h3>
            <p>
              Right to erasure baked in. Revoke your key and unpin from IPFS —
              your data becomes permanently inaccessible.
            </p>
          </div>
        </div>
      </section>

      {/* ═══ How It Works ═══ */}
      <section className={`${styles.section} container`}>
        <h2 className={styles.sectionTitle}>How It Works</h2>
        <div className={styles.steps}>
          <div className={styles.step}>
            <div className={styles.stepNumber}>1</div>
            <h3>Connect Your Wallet</h3>
            <p>Link your wallet — no email, no password. Your cryptographic identity <em>is</em> your account.</p>
          </div>
          <div className={styles.stepDivider} />
          <div className={styles.step}>
            <div className={styles.stepNumber}>2</div>
            <h3>Get Vaccinated</h3>
            <p>An authorized medical institution records your vaccination on-chain as a Soulbound Token.</p>
          </div>
          <div className={styles.stepDivider} />
          <div className={styles.step}>
            <div className={styles.stepNumber}>3</div>
            <h3>Own Your Data</h3>
            <p>Your record is permanently yours — verifiable, tamper-proof, and privacy-first.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
