# 💉 MedBadge 🛡️

**Because your health history shouldn't crumble in your wallet. 🗑️❌**

Ever had that **mini-heart attack** 😰 because you couldn't find your yellow vaccination booklet right before a flight? ✈️ Or wondered why your immune system doesn't get the same respect as your RPG character? 🎮👾

**Enter MedBadge.** 🌟 We turn your vaccination records into permanent, unchangeable, and totally verifiable **Soulbound Tokens** on the blockchain. ⛓️ It's like a digital health passport that you actually **own**, can't lose, and—best of all—gives you bragging rights. 😎

### Why you'll love it: 💖

- **Forever Proof 🧱:** Your records live on the Base chain. They don't fade, tear, or get lost in the laundry. 🧺🚫
- **You're in Charge 👑:** You own your data. Not a hospital, not a corporation. **You.** 🫵
- **Level Up 🚀:** Literally. Get vaccinated, earn points, and go from **Bronze 🥉** to **Diamond 💎**.
- **Real Perks 🎁:** Higher levels unlock real-world discounts. Finally, getting a shot pays off! 💸

---

### How it works ⚙️

1.  **Get Vaccinated 🏥**: Go to a verified provider.
2.  **Mint Your Badge 🎟️**: The provider issues a Soulbound Token directly to your wallet.
3.  **HODL Your Health 💎🙌**: View your shiny new badge, track your immunity level, and flex on anyone who questions your antibody game. 💪

---

<p align="center">
  <img alt="MedBadge Homepage 1" src="docs/assets/screenshot-homepage-1.png" width="100%" />
  <br />
  <img alt="MedBadge Homepage 2" src="docs/assets/screenshot-homepage-2.png" width="100%" />
</p>

---

## 🛠️ For Developers & Geeks 🤓

**Blockchain-based Vaccination Record Management System using Soulbound Tokens (ERC-5192)**

> Transform vaccination records into tamper-proof Soulbound Tokens deployed on the Base chain, giving users verifiable ownership of their health data.

---

## 🏗️ Architecture

```
MedBadge/
├── contracts/          # Foundry — Solidity smart contracts
│   ├── src/            # IERC5192, VaccineRegistry, RegistrarManager, MedBadgeSBT
│   ├── test/           # Unit, fuzz, and integration tests (85 tests)
│   └── script/         # Deployment scripts
├── backend/            # Hono + Bun — API server
│   └── src/
│       ├── config/     # Environment, constants, contract ABIs
│       ├── middleware/  # Auth (EOA+ERC-1271), rate-limit, CORS, error-handler
│       ├── routes/     # Metadata, badge, query, health endpoints
│       ├── services/   # Chain-reader, encryption, IPFS, badge-renderer, level-calculator, graph-client
│       ├── validators/ # Zod schemas
│       └── types/      # Shared TypeScript types
├── frontend/           # Next.js 16 — React UI
│   └── src/
│       ├── app/        # Pages: home, records, verify
│       ├── components/ # Header, Footer, Web3Provider
│       ├── config/     # Wagmi, contract ABIs
│       ├── lib/        # API client
│       └── messages/   # i18n (en, es, fr, de, pt, ja, ko, zh, ar)
└── subgraph/           # The Graph — event indexer
    ├── schema.graphql  # Entity definitions
    └── src/mapping.ts  # Event handlers
```

## 💻 Tech Stack

| Layer           | Technology                                            |
| --------------- | ----------------------------------------------------- |
| Chain           | Base (EVM L2)                                         |
| Token Standard  | ERC-721 + ERC-5192 (Soulbound)                        |
| Smart Contracts | Solidity 0.8.28, Foundry, OpenZeppelin v5             |
| Backend         | Hono, Bun, Viem, Satori, Sharp, Pinata, Upstash Redis |
| Frontend        | Next.js 16, Wagmi v2, ConnectKit, React Query         |
| Indexing        | The Graph (Subgraph Studio)                           |
| Storage         | IPFS (Pinata) + AES-256-GCM encryption                |

## 🚀 Quick Start

### Prerequisites

- [Bun](https://bun.sh) ≥ 1.0
- [Foundry](https://getfoundry.sh) (forge, cast, anvil)

### Install

```bash
bun install
```

### Smart Contracts

```bash
# Build
bun run contracts:build

# Test (85 tests)
bun run contracts:test

# Deploy to local Anvil
cd contracts
anvil &
forge script script/DeployMedBadge.s.sol --rpc-url http://localhost:8545 --broadcast
```

### Backend

```bash
# Copy and configure environment
cp backend/.env.example backend/.env

# Start development server
bun run backend:dev
```

### Frontend

```bash
# Copy and configure environment
cp frontend/.env.example frontend/.env.local

# Start development server
bun run frontend:dev
```

### Both (concurrent)

```bash
bun run dev
```

## 📜 Smart Contracts

| Contract           | Description                                                  |
| ------------------ | ------------------------------------------------------------ |
| `IERC5192`         | Minimal Soulbound NFT interface standard                     |
| `VaccineRegistry`  | On-chain extensible vaccine type registry                    |
| `RegistrarManager` | Institution-tier registrar permission management             |
| `MedBadgeSBT`      | Core Soulbound Token — mint, revoke, batch-revoke, reinstate |

### Key Features

- **Storage-optimized** `VaccinationRecord` struct — 2 slots (35 bytes)
- **Dual access control**: Phase 1 (owner direct) + Phase 2 (institution admin)
- **Revocation audit trail**: reason stored on-chain with reinstatement support
- **Batch operations**: mass recall via `batchRevokeRecords`
- **Emergency pause**: Pausable + ReentrancyGuard

## 🔌 API Endpoints

| Method   | Path                            | Auth | Description                        |
| -------- | ------------------------------- | ---- | ---------------------------------- |
| `GET`    | `/health`                       | —    | Health check                       |
| `GET`    | `/api/v1/user/:address/records` | —    | User vaccination records           |
| `GET`    | `/api/v1/user/:address/level`   | —    | User level & progress              |
| `GET`    | `/api/v1/vaccines`              | —    | Registered vaccine types           |
| `GET`    | `/api/v1/records/:tokenId`      | —    | Single record                      |
| `GET`    | `/api/v1/stats`                 | —    | System statistics                  |
| `GET`    | `/api/v1/badge/:tokenId`        | —    | Dynamic badge image (SVG/PNG/WebP) |
| `GET`    | `/api/v1/badge/:tokenId/json`   | —    | OpenSea metadata JSON              |
| `POST`   | `/api/v1/metadata/encrypt`      | ✓    | Encrypt PII with wallet key        |
| `POST`   | `/api/v1/metadata/upload`       | ✓    | Upload to IPFS                     |
| `DELETE` | `/api/v1/metadata/:cid`         | ✓    | GDPR unpin                         |

## 🔒 Security & Privacy

- **Self-Sovereign Data**: Encryption key derived from wallet signature (SHA-256)
- **GDPR Compliance**: Right to erasure via IPFS unpin + key destruction
- **Auth**: EOA + ERC-1271 smart contract wallet signature verification
- **Rate Limiting**: Tiered (public/authenticated/sensitive/badge) via Upstash
- **Soulbound**: ERC-5192 — tokens are non-transferable by design

## 🆙 User Level System

| Level       | Points   | Discount |
| ----------- | -------- | -------- |
| 🥉 Bronze   | 0–199    | 0%       |
| 🥈 Silver   | 200–499  | 5%       |
| 🥇 Gold     | 500–799  | 10%      |
| 💎 Platinum | 800–1199 | 15%      |
| 👑 Diamond  | 1200+    | 20%      |

**Formula**: `points = Σ (doses/maxDoses × 100) + fullImmunizationBonuses`

## 🗺️ Roadmap

Planned features and improvements for future releases:

### 🌐 Internationalization & Localization
