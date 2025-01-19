# MedBadge

Blockchain-based vaccination record management system using Soulbound Tokens (ERC-5192).

## Architecture

Three-contract system:
- **MedBadgeSBT** — ERC-721 + ERC-5192 soulbound vaccination tokens
- **VaccineRegistry** — Vaccine type management and validation
- **RegistrarManager** — Institution and registrar authorization

## Tech Stack

- Solidity ^0.8.20
- Foundry (forge, cast, anvil)
- OpenZeppelin Contracts v5

## Getting Started

```bash
# Install dependencies
bun install

# Build contracts
forge build

# Run tests
forge test -vvv
```
