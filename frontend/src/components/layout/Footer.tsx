/**
 * Footer component with links and project info.
 */
import Link from "next/link";
import styles from "./Footer.module.css";

export function Footer() {
    return (
        <footer className={styles.footer}>
            <div className={styles.container}>
                <div className={styles.grid}>
                    {/* Brand */}
                    <div className={styles.brand}>
                        <div className={styles.logo}>
                            <span>🛡️</span>
                            <span className={styles.logoText}>MedBadge</span>
                        </div>
                        <p className={styles.description}>
                            Blockchain-based vaccination record management, built on Base.
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div className={styles.linkGroup}>
                        <h4 className={styles.linkTitle}>Quick Links</h4>
                        <Link href="/" className={styles.link}>Home</Link>
                        <Link href="/records" className={styles.link}>My Records</Link>
                        <Link href="/verify" className={styles.link}>Verify</Link>
                    </div>

                    {/* Resources */}
                    <div className={styles.linkGroup}>
                        <h4 className={styles.linkTitle}>Resources</h4>
                        <a href="https://github.com/medbadge" className={styles.link} target="_blank" rel="noopener noreferrer">
                            GitHub
                        </a>
                        <a href="/docs" className={styles.link}>Documentation</a>
                    </div>
                </div>

                <div className={styles.bottom}>
                    <p>© {new Date().getFullYear()} MedBadge. All rights reserved.</p>
                    <p className={styles.chain}>Powered by Base &amp; ERC-5192</p>
                </div>
            </div>
        </footer>
    );
}
