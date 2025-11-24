#!/usr/bin/env bash
# ── sync-abis.sh ─────────────────────────────────────────────────────
# Copies compiled ABI JSON files from the Foundry build output (contracts/out/)
# to the subgraph ABI directory (subgraph/abis/).
#
# Run after any contract change:
#   ./scripts/sync-abis.sh
# ─────────────────────────────────────────────────────────────────────

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
CONTRACTS_OUT="$PROJECT_ROOT/contracts/out"
SUBGRAPH_ABIS="$PROJECT_ROOT/subgraph/abis"

# Contracts to sync — basename must match the Solidity file name
CONTRACTS=(
    "MedBadgeSBT"
    "VaccineRegistry"
    "RegistrarManager"
)

echo "🔄 Syncing ABIs from contracts/out/ → subgraph/abis/"

# Ensure Foundry output exists
if [ ! -d "$CONTRACTS_OUT" ]; then
    echo "❌ contracts/out/ not found. Run 'forge build' first."
    exit 1
fi

mkdir -p "$SUBGRAPH_ABIS"

for contract in "${CONTRACTS[@]}"; do
    SOURCE="$CONTRACTS_OUT/${contract}.sol/${contract}.json"
    DEST="$SUBGRAPH_ABIS/${contract}.json"

    if [ ! -f "$SOURCE" ]; then
        echo "⚠️  Skipping $contract — $SOURCE not found"
        continue
    fi

    # Extract only the ABI array from Foundry's full JSON output
    # (Foundry output contains abi, bytecode, metadata, etc.)
    if command -v jq &> /dev/null; then
        jq '.abi' "$SOURCE" > "$DEST"
    else
        # Fallback: copy the full JSON if jq is not installed
        cp "$SOURCE" "$DEST"
        echo "⚠️  jq not found — copied full JSON for $contract (contains extra fields)"
    fi

    echo "✅ $contract → $DEST"
done

echo "🎉 ABI sync complete"
