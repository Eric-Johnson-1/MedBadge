/**
 * Chain reader service — Viem-based on-chain data access.
 * Provides type-safe read-only access to MedBadge contracts.
 * All calls are `view` functions (zero Gas cost).
 */
import { type Address, getContract } from "viem";
import { publicClient } from "../config/chain";
import { env } from "../config/env";
import { MedBadgeSBTABI, VaccineRegistryABI, RegistrarManagerABI } from "../config/contracts";
import type { VaccinationRecord, VaccineType, Institution, RecordStatus } from "../types";

/** Contract instances */
const sbtContract = getContract({
    address: env.MEDBADGE_SBT_ADDRESS as Address,
    abi: MedBadgeSBTABI,
    client: publicClient,
});

const vaccineRegistryContract = getContract({
    address: env.VACCINE_REGISTRY_ADDRESS as Address,
    abi: VaccineRegistryABI,
    client: publicClient,
});

const registrarManagerContract = getContract({
    address: env.REGISTRAR_MANAGER_ADDRESS as Address,
    abi: RegistrarManagerABI,
    client: publicClient,
});

// ═══════════════════════════════════════════════════════════════════════
//                      SBT Contract Reads
// ═══════════════════════════════════════════════════════════════════════

/** Get a vaccination record by token ID */
export async function getRecord(tokenId: bigint): Promise<VaccinationRecord | null> {
    try {
        const [vaccineTypeId, dose, timestamp, expirationTimestamp, registrar, status] =
            await sbtContract.read.getRecord([tokenId]);

        const owner = await sbtContract.read.ownerOf([tokenId]);
        const metadataURI = await sbtContract.read.tokenURI([tokenId]);

        let revocationReason: string | undefined;
        if (Number(status) === 1) {
            revocationReason = await sbtContract.read.revocationReason([tokenId]);
        }

        return {
            tokenId,
            vaccineTypeId: Number(vaccineTypeId),
            dose: Number(dose),
            timestamp: Number(timestamp),
            expirationTimestamp: Number(expirationTimestamp),
            registrar: registrar as Address,
            owner: owner as Address,
            status: Number(status) as RecordStatus,
            revocationReason,
            metadataURI: metadataURI as string,
        };
    } catch {
        return null;
    }
}

/** Check if a record is valid (active and not expired) */
export async function isRecordValid(tokenId: bigint): Promise<boolean> {
    try {
        return await sbtContract.read.isRecordValid([tokenId]) as boolean;
    } catch {
        return false;
    }
}

/** Get total supply of minted tokens */
export async function getTotalSupply(): Promise<bigint> {
    return await sbtContract.read.totalSupply() as bigint;
}
