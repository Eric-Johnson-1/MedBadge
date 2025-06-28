# MedBadge

Blockchain-based vaccination record management system using Soulbound Tokens (ERC-5192).

## Architecture

- **Contracts** — ERC-721 + ERC-5192 soulbound vaccination tokens (Foundry)
- **Backend** — Hono + Bun edge-ready REST API
- **Frontend** — Next.js 15 + wagmi + RainbowKit

## Quick Start

```bash
bun install

# Contracts
forge build && forge test -vvv

# Backend
cd backend && bun run dev

# Frontend
cd frontend && bun run dev
```
