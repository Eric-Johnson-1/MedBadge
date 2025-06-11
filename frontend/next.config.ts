import type { NextConfig } from "next";

/**
 * Next.js production configuration.
 * @see https://nextjs.org/docs/app/api-reference/config/next-config-js
 */
const nextConfig: NextConfig = {
    /** Standalone output for Docker/container deployments */
    output: "standalone",

    /** Disable X-Powered-By header (information disclosure) */
    poweredByHeader: false,

    /** React strict mode for catching potential problems */
    reactStrictMode: true,

    /** Security headers — applied to all routes */
    headers: async () => [
        {
            source: "/(.*)",
            headers: [
                {
                    key: "X-Frame-Options",
                    value: "DENY",
                },
                {
                    key: "X-Content-Type-Options",
                    value: "nosniff",
                },
                {
                    key: "Referrer-Policy",
                    value: "strict-origin-when-cross-origin",
                },
                {
                    key: "Permissions-Policy",
                    value: "camera=(), microphone=(), geolocation=()",
                },
                {
                    key: "Strict-Transport-Security",
                    value: "max-age=63072000; includeSubDomains; preload",
                },
            ],
        },
    ],

    /** Image optimization domains */
    images: {
        remotePatterns: [
            {
                protocol: "https",
                hostname: "gateway.pinata.cloud",
            },
            {
                protocol: "https",
                hostname: "*.ipfs.dweb.link",
            },
        ],
    },
};

export default nextConfig;
