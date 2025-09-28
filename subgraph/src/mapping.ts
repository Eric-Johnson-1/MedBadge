/**
 * MedBadge Subgraph — Event Handlers
 *
 * Indexes the following events from MedBadgeSBT contract:
 * - VaccinationMinted: Creates VaccinationRecord and User entities
 * - RecordRevoked: Updates record status, creates RevocationEvent audit trail
 * - RecordReinstated: Restores record status, creates ReinstatementEvent audit trail
 * - Transfer: Tracks minting (from = 0x0)
 *
 * Uses contract binding (eth_call) to fetch fields not included in events:
 * - expirationTimestamp (from getRecord)
 * - metadataURI (from tokenURI)
 */
import { BigInt, Address } from "@graphprotocol/graph-ts";
import {
    MedBadgeSBT,
    VaccinationMinted as VaccinationMintedEvent,
    RecordRevoked as RecordRevokedEvent,
    RecordReinstated as RecordReinstatedEvent,
    Transfer as TransferEvent,
} from "../generated/MedBadgeSBT/MedBadgeSBT";
import {
    VaccinationRecord,
    User,
    MedBadgeStats,
    RevocationEvent,
    ReinstatementEvent,
} from "../generated/schema";

// ═══════════════════════════════════════════════════════════════════════
//                    Helper Functions
// ═══════════════════════════════════════════════════════════════════════

/** Zero address constant */
const ZERO_ADDRESS = Address.fromString("0x0000000000000000000000000000000000000000");

/**
 * Get or create the global stats singleton.
 * Always uses ID "global" for deterministic access.
 */
function getOrCreateStats(): MedBadgeStats {
    let stats = MedBadgeStats.load("global");
    if (stats === null) {
        stats = new MedBadgeStats("global");
        stats.totalRecords = BigInt.zero();
        stats.totalUsers = BigInt.zero();
        stats.totalInstitutions = BigInt.zero();
        stats.totalVaccineTypes = BigInt.zero();
        stats.lastUpdatedBlock = BigInt.zero();
        stats.lastUpdatedTimestamp = BigInt.zero();
    }
    return stats;
}

/**
 * Get or create a User entity by wallet address.
 * Increments totalUsers on first creation.
 */
function getOrCreateUser(address: Address, timestamp: BigInt): User {
    const id = address.toHexString();
    let user = User.load(id);
    if (user === null) {
        user = new User(id);
        user.address = address;
        user.recordCount = BigInt.zero();
        user.firstMintTimestamp = timestamp;
        user.lastMintTimestamp = timestamp;

        // Increment global user count
        const stats = getOrCreateStats();
        stats.totalUsers = stats.totalUsers.plus(BigInt.fromI32(1));
        stats.save();
    }
    return user;
}

// ═══════════════════════════════════════════════════════════════════════
//                    Event Handlers
// ═══════════════════════════════════════════════════════════════════════

/**
 * Handle VaccinationMinted event.
 * Creates a new VaccinationRecord entity and updates the User.
 * Performs eth_call to fetch expirationTimestamp and metadataURI
 * (these fields are not included in the event parameters).
 */
export function handleVaccinationMinted(event: VaccinationMintedEvent): void {
    const tokenId = event.params.tokenId;
    const id = tokenId.toString();

    // Create vaccination record
    const record = new VaccinationRecord(id);
    record.tokenId = tokenId;
    record.vaccineTypeId = event.params.vaccineTypeId;
    record.dose = event.params.dose;
    record.timestamp = BigInt.fromI64(event.params.timestamp);
    record.registrar = event.params.registrar;
    record.status = "Active";
    record.revocationReason = null;
    record.mintBlockNumber = event.block.number;
    record.mintTransactionHash = event.transaction.hash;

    // ── Fetch missing fields via contract binding (eth_call) ──
    // These are not included in the VaccinationMinted event parameters
    const contract = MedBadgeSBT.bind(event.address);

    // Fetch expirationTimestamp from getRecord()
    const recordResult = contract.try_getRecord(tokenId);
    if (!recordResult.reverted) {
        // getRecord returns: (vaccineTypeId, dose, timestamp, expirationTimestamp, registrar, status)
        record.expirationTimestamp = BigInt.fromI64(recordResult.value.getExpirationTimestamp());
    } else {
        record.expirationTimestamp = BigInt.zero();
    }

    // Fetch metadataURI from tokenURI()
    const uriResult = contract.try_tokenURI(tokenId);
    if (!uriResult.reverted) {
        record.metadataURI = uriResult.value;
    } else {
        record.metadataURI = "";
    }

    // Link to user entity
    const user = getOrCreateUser(event.params.vaccinee, event.block.timestamp);
    record.vaccinee = user.id;
    record.save();

    // Update user stats
    user.recordCount = user.recordCount.plus(BigInt.fromI32(1));
    user.lastMintTimestamp = event.block.timestamp;
    user.save();

    // Update global stats
    const stats = getOrCreateStats();
    stats.totalRecords = stats.totalRecords.plus(BigInt.fromI32(1));
    stats.lastUpdatedBlock = event.block.number;
    stats.lastUpdatedTimestamp = event.block.timestamp;
    stats.save();
}

/**
 * Handle RecordRevoked event.
 * Updates the record status to "Revoked" and creates an immutable audit trail entity.
 */
export function handleRecordRevoked(event: RecordRevokedEvent): void {
    const tokenId = event.params.tokenId;
    const id = tokenId.toString();

    // Update the record status
    const record = VaccinationRecord.load(id);
    if (record !== null) {
        record.status = "Revoked";
        record.revocationReason = event.params.reason;
        record.save();
    }

    // Create immutable revocation audit event
    const revocationId = event.transaction.hash.toHexString() + "-" + event.logIndex.toString();
    const revocation = new RevocationEvent(revocationId);
    revocation.tokenId = tokenId;
    revocation.revokedBy = event.params.revokedBy;
    revocation.reason = event.params.reason;
    revocation.blockNumber = event.block.number;
    revocation.timestamp = event.block.timestamp;
    revocation.transactionHash = event.transaction.hash;
    revocation.save();
}

/**
 * Handle RecordReinstated event.
 * Restores the record status to "Active" and creates an audit trail entity.
 */
export function handleRecordReinstated(event: RecordReinstatedEvent): void {
    const tokenId = event.params.tokenId;
    const id = tokenId.toString();

    // Restore the record status
    const record = VaccinationRecord.load(id);
    if (record !== null) {
        record.status = "Active";
        record.revocationReason = null;
        record.save();
    }

    // Create immutable reinstatement audit event
    const reinstatementId = event.transaction.hash.toHexString() + "-" + event.logIndex.toString();
    const reinstatement = new ReinstatementEvent(reinstatementId);
    reinstatement.tokenId = tokenId;
    reinstatement.reinstatedBy = event.params.reinstatedBy;
    reinstatement.blockNumber = event.block.number;
    reinstatement.timestamp = event.block.timestamp;
    reinstatement.transactionHash = event.transaction.hash;
    reinstatement.save();
}

/**
 * Handle Transfer event.
 * For SBTs, this only fires on mint (from = 0x0).
 * Used to capture the vaccinee address link if VaccinationMinted handler
 * hasn't already created the record.
 */
export function handleTransfer(event: TransferEvent): void {
    // Only process minting events (from zero address)
    if (event.params.from.notEqual(ZERO_ADDRESS)) {
        return;
    }

    // Ensure user entity exists for the recipient
    getOrCreateUser(event.params.to, event.block.timestamp);
}
