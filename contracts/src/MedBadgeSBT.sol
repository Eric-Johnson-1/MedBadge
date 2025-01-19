// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/introspection/ERC165.sol";
import "./interfaces/IERC5192.sol";
import "./VaccineRegistry.sol";
import "./RegistrarManager.sol";

/// @title MedBadgeSBT — Soulbound Vaccination Record Token
/// @notice Each token represents a single vaccination dose administered to a patient.
///         Tokens are permanently bound to the recipient (non-transferable, ERC-5192 compliant).
///         Records can be revoked for error correction or vaccine recalls, and reinstated if needed.
/// @dev Architecture:
///      - Inherits ERC-721 for NFT compatibility (wallets, explorers, marketplaces display correctly)
///      - Implements IERC5192 for SBT semantics (locked() always returns true)
///      - Overrides _update() to prevent any transfer except mint and burn
///      - Does NOT use ERC-721 Enumerable (saves ~20,000 Gas per mint; use The Graph for enumeration)
///      - VaccinationRecord struct is optimized for storage slot packing (2 slots instead of 5)
contract MedBadgeSBT is ERC721, IERC5192, ReentrancyGuard {
    // ═══════════════════════════════════════════════════════════════════════
    //                              TYPES
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Compact vaccination record structure (storage-slot optimized)
    /// @dev Field layout for EVM storage packing:
    ///      Slot 1: vaccineTypeId(2) + dose(1) + timestamp(6) + expirationTimestamp(6) + registrar(17 bytes of 20)
    ///      Slot 2: registrar(remaining 3 bytes)
    ///      Total: 35 bytes across 2 slots — 60% cheaper than naïve uint256 implementation (5 slots)
    struct VaccinationRecord {
        uint16 vaccineTypeId;       // Reference to VaccineRegistry (2 bytes)
        uint8 dose;                  // Current dose number, 1-indexed (1 byte)
        uint48 timestamp;            // Vaccination timestamp — sufficient until year 8,925,512 (6 bytes)
        uint48 expirationTimestamp;  // Expiration timestamp, 0 = never expires (6 bytes)
        address registrar;           // Address of the registrar who minted this record (20 bytes)
    }

    /// @notice Status of a vaccination record
    enum RecordStatus {
        Active,
        Revoked
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                            STATE
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Auto-incrementing token ID counter
    uint256 private _nextTokenId;

    /// @notice Reference to the VaccineRegistry contract
    VaccineRegistry public immutable vaccineRegistry;

    /// @notice Reference to the RegistrarManager contract
    RegistrarManager public immutable registrarManager;

    /// @notice Mapping from token ID to its vaccination record data
    mapping(uint256 => VaccinationRecord) public records;

    /// @notice Mapping from token ID to its metadata URI (IPFS or dynamic rendering service)
    mapping(uint256 => string) private _tokenURIs;

    /// @notice Mapping from token ID to its current status (Active or Revoked)
    mapping(uint256 => RecordStatus) public recordStatus;

    /// @notice Mapping from token ID to the reason for revocation (empty if not revoked)
    mapping(uint256 => string) public revocationReason;

    // ═══════════════════════════════════════════════════════════════════════
    //                            EVENTS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Emitted when a new vaccination record SBT is minted
    event VaccinationMinted(
        uint256 indexed tokenId,
        address indexed vaccinee,
        uint16 vaccineTypeId,
        uint8 dose,
        uint48 timestamp,
        address indexed registrar
    );

    /// @notice Emitted when a vaccination record is revoked (error correction / vaccine recall)
    event RecordRevoked(uint256 indexed tokenId, address indexed revokedBy, string reason);

    /// @notice Emitted when a mistakenly revoked record is reinstated
    event RecordReinstated(uint256 indexed tokenId, address indexed reinstatedBy);

    // ═══════════════════════════════════════════════════════════════════════
    //                            ERRORS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Thrown when trying to transfer an SBT (transfers are not allowed)
    error SBTTransferNotAllowed();

    /// @notice Thrown when the vaccine type or dose number is invalid
    error InvalidVaccineOrDose();

    /// @notice Thrown when the expiration timestamp is in the past
    error ExpirationMustBeInFuture();

    /// @notice Thrown when a non-authorized user tries to revoke a record
    error NotAuthorizedToRevoke();

    /// @notice Thrown when trying to revoke an already revoked record
    error RecordAlreadyRevoked();

    /// @notice Thrown when trying to reinstate a record that is not revoked
    error RecordNotRevoked();

    /// @notice Thrown when the revocation reason is empty
    error ReasonRequired();

    /// @notice Thrown when the batch size exceeds the maximum limit
    error BatchTooLarge();

    /// @notice Thrown when the vaccinee address is invalid
    error InvalidVaccineeAddress();

    /// @notice Thrown when the metadata URI is empty
    error EmptyMetadataURI();

    // ═══════════════════════════════════════════════════════════════════════
    //                         CONSTANTS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Maximum number of records that can be batch-revoked in a single transaction
    uint256 public constant MAX_BATCH_REVOKE = 200;

    // ═══════════════════════════════════════════════════════════════════════
    //                          CONSTRUCTOR
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Initialize the MedBadge SBT contract
    /// @param _vaccineRegistry Address of the deployed VaccineRegistry contract
    /// @param _registrarManager Address of the deployed RegistrarManager contract
    constructor(
        address _vaccineRegistry,
        address _registrarManager
    ) ERC721("MedBadge Vaccination Record", "MEDBADGE") {
        vaccineRegistry = VaccineRegistry(_vaccineRegistry);
        registrarManager = RegistrarManager(_registrarManager);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                        MINT FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Mint a new vaccination record SBT
    /// @dev Only callable by active registrars (verified via RegistrarManager).
    ///      The token is immediately locked (ERC-5192) upon minting.
    /// @param vaccinee The address of the person who received the vaccination
    /// @param vaccineTypeId The vaccine type ID (must be active in VaccineRegistry)
    /// @param dose The dose number (1-indexed, must be <= maxDoses for the vaccine type)
    /// @param expirationTimestamp When this record expires (0 = never expires)
    /// @param metadataURI URI pointing to the token metadata (IPFS or dynamic rendering)
    /// @return tokenId The ID of the newly minted token
    function mintVaccination(
        address vaccinee,
        uint16 vaccineTypeId,
        uint8 dose,
        uint48 expirationTimestamp,
        string calldata metadataURI
    ) external whenNotPaused nonReentrant returns (uint256) {
        // Access control: only active registrars in active institutions can mint
        if (!registrarManager.isRegistrar(msg.sender)) {
            revert RegistrarManager.NotActiveRegistrar();
        }

        // Validate vaccination parameters against the on-chain registry
        if (!vaccineRegistry.isValidVaccination(vaccineTypeId, dose)) {
            revert InvalidVaccineOrDose();
        }

        // Validate expiration timestamp (0 means no expiration)
        if (expirationTimestamp != 0 && expirationTimestamp <= uint48(block.timestamp)) {
            revert ExpirationMustBeInFuture();
        }

        // Validate vaccinee address
        if (vaccinee == address(0)) revert InvalidVaccineeAddress();

        // Validate metadata URI
        if (bytes(metadataURI).length == 0) revert EmptyMetadataURI();

        // Mint the SBT
        uint256 tokenId = _nextTokenId++;
        _safeMint(vaccinee, tokenId);

        // Store the compact vaccination record
        records[tokenId] = VaccinationRecord({
            vaccineTypeId: vaccineTypeId,
            dose: dose,
            timestamp: uint48(block.timestamp),
            expirationTimestamp: expirationTimestamp,
            registrar: msg.sender
        });

        // Store the metadata URI
        _tokenURIs[tokenId] = metadataURI;

        // Emit ERC-5192 Locked event — SBT is locked immediately upon minting
        emit Locked(tokenId);

        // Emit detailed vaccination event for The Graph indexing
        emit VaccinationMinted(
            tokenId,
            vaccinee,
            vaccineTypeId,
            dose,
            uint48(block.timestamp),
            msg.sender
        );

        return tokenId;
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                    REVOCATION & REINSTATEMENT
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Revoke an incorrect vaccination record
    /// @dev Only the original minting registrar or the contract owner can revoke a record.
    ///      Revocation does NOT burn the token — the SBT still exists but is marked as Revoked.
    ///      This preserves the full audit trail while excluding the record from level calculations.
    /// @param tokenId The token ID to revoke
    /// @param reason The reason for revocation (stored on-chain for auditability; must not be empty)
    function revokeRecord(uint256 tokenId, string calldata reason) external {
        VaccinationRecord storage record = records[tokenId];

        // Authorization: original registrar or contract owner (multisig)
        if (msg.sender != record.registrar && msg.sender != registrarManager.owner()) {
            revert NotAuthorizedToRevoke();
        }

        // Cannot revoke an already revoked record
        if (recordStatus[tokenId] == RecordStatus.Revoked) revert RecordAlreadyRevoked();

        // Reason is mandatory for audit trail
        if (bytes(reason).length == 0) revert ReasonRequired();

        recordStatus[tokenId] = RecordStatus.Revoked;
        revocationReason[tokenId] = reason;

        emit RecordRevoked(tokenId, msg.sender, reason);
    }

    /// @notice Batch revoke multiple records (for vaccine recalls or data corrections)
    /// @dev Only callable by the contract owner (multisig). Limited to MAX_BATCH_REVOKE to prevent gas exhaustion.
    ///      Already-revoked records are silently skipped.
    /// @param tokenIds Array of token IDs to revoke
    /// @param reason The shared reason for batch revocation
    function batchRevokeRecords(uint256[] calldata tokenIds, string calldata reason) external {
        // Only owner can batch revoke
        if (msg.sender != registrarManager.owner()) revert NotAuthorizedToRevoke();

        // Prevent gas exhaustion with large batches
        if (tokenIds.length > MAX_BATCH_REVOKE) revert BatchTooLarge();

        // Reason is mandatory
        if (bytes(reason).length == 0) revert ReasonRequired();

        for (uint256 i = 0; i < tokenIds.length; i++) {
            // Skip already revoked records silently
            if (recordStatus[tokenIds[i]] == RecordStatus.Active) {
                recordStatus[tokenIds[i]] = RecordStatus.Revoked;
                revocationReason[tokenIds[i]] = reason;
                emit RecordRevoked(tokenIds[i], msg.sender, reason);
            }
        }
    }

    /// @notice Reinstate a mistakenly revoked record
    /// @dev Only callable by the contract owner (multisig).
    ///      Uses `delete` on revocationReason to reclaim storage and earn Gas refund.
    /// @param tokenId The token ID to reinstate
    function reinstateRecord(uint256 tokenId) external {
        if (msg.sender != registrarManager.owner()) revert NotAuthorizedToRevoke();
        if (recordStatus[tokenId] != RecordStatus.Revoked) revert RecordNotRevoked();

        recordStatus[tokenId] = RecordStatus.Active;
        delete revocationReason[tokenId]; // Reclaim storage → Gas refund

        emit RecordReinstated(tokenId, msg.sender);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                     ERC-5192: SOULBOUND LOGIC
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Returns whether a token is locked (SBT: always true)
    /// @dev Reverts for non-existent tokens, as required by ERC-5192
    /// @param tokenId The token ID to check
    /// @return True — all MedBadge tokens are permanently locked
    function locked(uint256 tokenId) external view override returns (bool) {
        _requireOwned(tokenId);
        return true; // SBT: always locked, never transferable
    }

    /// @dev Override _update to prevent transfers. Only mint (from == 0) and burn (to == 0) are allowed.
    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert SBTTransferNotAllowed();
        }
        return super._update(to, tokenId, auth);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                         TOKEN URI
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Returns the metadata URI for a given token
    /// @dev URI can point to IPFS (static) or a dynamic rendering service
    /// @param tokenId The token ID
    /// @return The metadata URI string
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        return _tokenURIs[tokenId];
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                        VIEW FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Get the full vaccination record for a token
    /// @param tokenId The token ID to query
    /// @return vaccineTypeId The vaccine type ID
    /// @return dose The dose number
    /// @return timestamp The vaccination timestamp
    /// @return expirationTimestamp The expiration timestamp (0 = never)
    /// @return registrar The registrar who minted this record
    /// @return status The current record status (Active or Revoked)
    function getRecord(uint256 tokenId)
        external
        view
        returns (
            uint16 vaccineTypeId,
            uint8 dose,
            uint48 timestamp,
            uint48 expirationTimestamp,
            address registrar,
            RecordStatus status
        )
    {
        _requireOwned(tokenId);
        VaccinationRecord storage record = records[tokenId];
        return (
            record.vaccineTypeId,
            record.dose,
            record.timestamp,
            record.expirationTimestamp,
            record.registrar,
            recordStatus[tokenId]
        );
    }

    /// @notice Check if a record is currently valid (active and not expired)
    /// @param tokenId The token ID to check
    /// @return True if the record is active and not past its expiration date
    function isRecordValid(uint256 tokenId) external view returns (bool) {
        if (recordStatus[tokenId] == RecordStatus.Revoked) return false;

        VaccinationRecord storage record = records[tokenId];
        // If expirationTimestamp is 0, the record never expires
        if (record.expirationTimestamp == 0) return true;
        // Otherwise, check if we're still before the expiration
        return uint48(block.timestamp) < record.expirationTimestamp;
    }

    /// @notice Get the total number of minted tokens (including revoked ones)
    /// @return The total supply
    function totalSupply() external view returns (uint256) {
        return _nextTokenId;
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                     ERC-165 INTERFACE SUPPORT
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Check if the contract supports a given interface
    /// @dev Returns true for ERC-721, ERC-5192, and ERC-165
    function supportsInterface(bytes4 interfaceId) public view override returns (bool) {
        return interfaceId == type(IERC5192).interfaceId || super.supportsInterface(interfaceId);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                         PAUSE PROXY
    // ═══════════════════════════════════════════════════════════════════════

    /// @dev Internal modifier proxying to RegistrarManager's paused state
    modifier whenNotPaused() {
        require(!registrarManager.paused(), "MedBadgeSBT: paused");
        _;
    }
}
