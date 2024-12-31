# MedBadge

Blockchain-based vaccination record management system using Soulbound Tokens (ERC-5192).

## Architecture

Three-contract system:
- **MedBadgeSBT** — ERC-721 + ERC-5192 soulbound vaccination tokens
- **VaccineRegistry** — Vaccine type management and validation
- **RegistrarManager** — Institution and registrar authorization

## Tech Stack

- Solidity ^0.8.20
- Hardhat
- OpenZeppelin Contracts

## Getting Started

```bash
npm install
npx hardhat compile
npx hardhat test
```
