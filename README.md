# MedBadge

Blockchain-based vaccination record management system using Soulbound Tokens (ERC-5192).

## Architecture

- **MedBadgeSBT** — ERC-721 + ERC-5192 soulbound vaccination tokens
- **VaccineRegistry** — Vaccine type management and validation
- **RegistrarManager** — Institution and registrar authorization

## Tech Stack

- Solidity ^0.8.20
- Foundry (forge, cast, anvil)
- OpenZeppelin Contracts v5

## Quick Start

```bash
bun install
forge build
forge test -vvv
```

## Testing

```bash
# Unit tests
forge test --match-contract MedBadgeSBTTest

# Integration tests
forge test --match-contract IntegrationTest

# Fuzz tests
forge test --match-contract FuzzTest
```
