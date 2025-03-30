/**
 * The Graph subgraph client — indexed queries for MedBadge data.
 * Provides efficient off-chain querying of vaccination records and system stats,
 * avoiding the need for expensive on-chain enumeration.
 *
 * The subgraph indexes VaccinationMinted, RecordRevoked, and RecordReinstated events.
 */
import { env } from "../config/env";
import type { VaccinationRecord, SystemStats } from "../types";
import { RecordStatus } from "../types";
import type { Address } from "viem";

/** GraphQL query options for user records */
interface QueryOptions {
    status?: "active" | "revoked" | "all";
    vaccine?: string;
    limit: number;
    offset: number;
}

/**
 * Execute a GraphQL query against The Graph subgraph.
 */
async function graphQuery<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
    const response = await fetch(env.THE_GRAPH_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
    });

    if (!response.ok) {
        throw new Error(`The Graph query failed: ${response.status} ${response.statusText}`);
    }

    const json = (await response.json()) as { data?: T; errors?: Array<{ message: string }> };

    if (json.errors?.length) {
        throw new Error(`The Graph query error: ${json.errors[0]!.message}`);
    }

    if (!json.data) {
        throw new Error("The Graph returned empty data");
    }

    return json.data;
}

// ═══════════════════════════════════════════════════════════════════════
//                    Subgraph Query Functions
// ═══════════════════════════════════════════════════════════════════════

/** Raw subgraph record type */
interface SubgraphRecord {
    id: string;
    tokenId: string;
    vaccinee: string;
    vaccineTypeId: string;
    dose: string;
    timestamp: string;
    expirationTimestamp: string;
    registrar: string;
    status: string;
    metadataURI: string;
    revocationReason: string | null;
}

/**
 * Build a type-safe GraphQL where filter object for user records.
 * Uses structured objects instead of string interpolation for safety.
 */
function buildUserRecordsFilter(
    address: Address,
    options: QueryOptions,
): Record<string, unknown> {
    const where: Record<string, unknown> = {
        vaccinee: address.toLowerCase(),
    };

    if (options.status === "active") where.status = "Active";
    if (options.status === "revoked") where.status = "Revoked";

    if (options.vaccine) {
        const vaccineIds = options.vaccine.split(",").map((v) => v.trim());
        where.vaccineTypeId_in = vaccineIds;
    }

    return where;
}

/**
 * Query user vaccination records from The Graph subgraph.
 * Uses GraphQL variables for all dynamic values (no string interpolation).
 * Supports filtering by status and vaccine type, with pagination.
 */
export async function queryUserRecords(
    address: Address,
    options: QueryOptions,
): Promise<VaccinationRecord[]> {
    const where = buildUserRecordsFilter(address, options);

    const query = `
    query UserRecords($where: VaccinationRecord_filter!, $first: Int!, $skip: Int!) {
      vaccinationRecords(
        where: $where
        first: $first
        skip: $skip
        orderBy: timestamp
        orderDirection: desc
      ) {
        id
        tokenId
        vaccinee
        vaccineTypeId
        dose
        timestamp
        expirationTimestamp
        registrar
        status
        metadataURI
        revocationReason
      }
    }
  `;

    const data = await graphQuery<{ vaccinationRecords: SubgraphRecord[] }>(query, {
        where,
        first: options.limit,
        skip: options.offset,
    });

    return data.vaccinationRecords.map(mapSubgraphRecord);
}

/**
 * Query system-wide statistics from The Graph subgraph.
 */
export async function querySystemStats(): Promise<SystemStats> {
    const query = `
    query SystemStats {
      medbadgeStats(id: "global") {
        totalRecords
        totalUsers
        totalInstitutions
        totalVaccineTypes
      }
    }
  `;

    const data = await graphQuery<{
        medbadgeStats: {
            totalRecords: string;
            totalUsers: string;
            totalInstitutions: string;
            totalVaccineTypes: string;
        } | null;
    }>(query);

    if (!data.medbadgeStats) {
        throw new Error("No stats entity found in subgraph");
    }

    return {
        totalRecords: parseInt(data.medbadgeStats.totalRecords, 10),
        totalUsers: parseInt(data.medbadgeStats.totalUsers, 10),
        totalInstitutions: parseInt(data.medbadgeStats.totalInstitutions, 10),
        totalVaccineTypes: parseInt(data.medbadgeStats.totalVaccineTypes, 10),
    };
}

/**
 * Query records by vaccine type (useful for batch recall lookups).
 */
export async function queryRecordsByVaccineType(
    vaccineTypeId: number,
    limit: number = 100,
): Promise<VaccinationRecord[]> {
    const query = `
    query RecordsByVaccine($where: VaccinationRecord_filter!, $first: Int!) {
      vaccinationRecords(
        where: $where
        first: $first
        orderBy: timestamp
        orderDirection: desc
      ) {
        id
        tokenId
        vaccinee
        vaccineTypeId
        dose
        timestamp
        expirationTimestamp
        registrar
        status
        metadataURI
        revocationReason
      }
    }
  `;

    const data = await graphQuery<{ vaccinationRecords: SubgraphRecord[] }>(query, {
        where: { vaccineTypeId, status: "Active" },
        first: limit,
    });

    return data.vaccinationRecords.map(mapSubgraphRecord);
}

/** Map subgraph record to application type */
function mapSubgraphRecord(r: SubgraphRecord): VaccinationRecord {
    return {
        tokenId: BigInt(r.tokenId),
        vaccineTypeId: parseInt(r.vaccineTypeId, 10),
        dose: parseInt(r.dose, 10),
        timestamp: parseInt(r.timestamp, 10),
        expirationTimestamp: parseInt(r.expirationTimestamp, 10),
        registrar: r.registrar as Address,
        owner: r.vaccinee as Address,
        status: r.status === "Revoked" ? RecordStatus.Revoked : RecordStatus.Active,
        revocationReason: r.revocationReason ?? undefined,
        metadataURI: r.metadataURI,
    };
}
