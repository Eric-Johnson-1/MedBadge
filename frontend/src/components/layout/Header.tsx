"use client";

/**
 * Navigation header with glassmorphic design, wallet connection, language switcher, and mobile menu.
 */
import { useState } from "react";
import Link from "next/link";
import { ConnectKitButton } from "connectkit";
import { LanguageSwitcher } from "@/components/wallet/LanguageSwitcher";
import styles from "./Header.module.css";

const navLinks = [
    { href: "/", label: "Home" },
    { href: "/records", label: "My Records" },
    { href: "/verify", label: "Verify" },
];

export function Header() {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <header className={styles.header}>
            <div className={styles.container}>
                {/* Logo */}
                <Link href="/" className={styles.logo}>
                    <span className={styles.logoIcon}>🛡️</span>
                    <span className={styles.logoText}>MedBadge</span>
                </Link>

                {/* Desktop Nav */}
                <nav className={styles.desktopNav}>
                    {navLinks.map((link) => (
                        <Link key={link.href} href={link.href} className={styles.navLink}>
                            {link.label}
                        </Link>
                    ))}
                </nav>

                {/* Language + Wallet + Mobile Toggle */}
                <div className={styles.actions}>
                    <LanguageSwitcher />
                    <ConnectKitButton />
                    <button
                        className={styles.mobileToggle}
                        onClick={() => setMobileOpen(!mobileOpen)}
                        aria-label="Toggle menu"
                    >
                        <span className={`${styles.hamburger} ${mobileOpen ? styles.open : ""}`} />
                    </button>
                </div>
            </div>

            {/* Mobile Nav */}
            {mobileOpen && (
                <nav className={styles.mobileNav}>
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={styles.mobileNavLink}
                            onClick={() => setMobileOpen(false)}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>
            )}
        </header>
    );
}
