# MedBadge

Blockchain-based vaccination record management system using Soulbound Tokens (ERC-5192).

## Architecture

- **MedBadgeSBT** — ERC-721 + ERC-5192 soulbound vaccination tokens
- **VaccineRegistry** — Vaccine type management and validation
- **RegistrarManager** — Institution and registrar authorization
- **Backend API** — Hono + Bun edge-ready REST API

## Tech Stack

- Solidity ^0.8.20 + Foundry
- Hono + Bun (Backend)
- OpenZeppelin Contracts v5

## Quick Start

```bash
bun install

# Contracts
forge build && forge test -vvv

# Backend
cd backend && bun run dev
```
