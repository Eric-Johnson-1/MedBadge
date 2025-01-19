// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable2Step.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/// @title RegistrarManager — Institution-based registrar permission management
/// @notice Implements a two-tier permission model:
///         - Owner (multisig) registers medical institutions and their admin addresses
///         - Institution admins manage their own registrars (add/remove)
///         This eliminates the need for the contract owner to manage individual registrars.
/// @dev Phase 1: Owner directly manages registrars via `ownerAddRegistrar`.
///      Phase 2: Institution admins manage registrars via `addRegistrar` / `removeRegistrar`.
contract RegistrarManager is Ownable2Step, Pausable {
    // ═══════════════════════════════════════════════════════════════════════
    //                              TYPES
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Represents a registered medical institution
    /// @param name Human-readable institution name
    /// @param admin Address authorized to manage this institution's registrars (should be multisig)
    /// @param active Whether the institution is currently operational
    /// @param registrarCount Number of active registrars under this institution
    struct Institution {
        string name;
        address admin;
        bool active;
        uint32 registrarCount;
    }

    /// @notice Information about an individual registrar
    /// @param institutionId The ID of the institution this registrar belongs to
    /// @param active Whether this registrar is currently authorized to mint SBTs
    struct RegistrarInfo {
        uint16 institutionId;
        bool active;
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                            STATE
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Auto-incrementing ID counter for institutions (starts at 1, 0 = unassigned)
    uint16 public nextInstitutionId = 1;

    /// @notice Mapping from institution ID to its details
    mapping(uint16 => Institution) public institutions;

    /// @notice Mapping from registrar address to their info
    mapping(address => RegistrarInfo) public registrars;

    // ═══════════════════════════════════════════════════════════════════════
    //                            EVENTS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Emitted when a new institution is registered
    event InstitutionRegistered(uint16 indexed id, string name, address indexed admin);

    /// @notice Emitted when an institution is deactivated
    event InstitutionDeactivated(uint16 indexed id);

    /// @notice Emitted when an institution is reactivated
    event InstitutionReactivated(uint16 indexed id);

    /// @notice Emitted when the institution admin address is updated
    event InstitutionAdminUpdated(uint16 indexed id, address indexed oldAdmin, address indexed newAdmin);

    /// @notice Emitted when a registrar is added to an institution
    event RegistrarAdded(address indexed registrar, uint16 indexed institutionId);

    /// @notice Emitted when a registrar is removed from an institution
    event RegistrarRemoved(address indexed registrar, uint16 indexed institutionId);

    // ═══════════════════════════════════════════════════════════════════════
    //                            ERRORS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Thrown when a non-registrar tries to perform a registrar-only action
    error NotActiveRegistrar();

    /// @notice Thrown when the caller is not the institution admin
    error NotInstitutionAdmin();

    /// @notice Thrown when the institution is not active
    error InstitutionNotActive();

    /// @notice Thrown when the institution does not exist
    error InstitutionNotFound();

    /// @notice Thrown when trying to deactivate an already inactive institution
    error InstitutionAlreadyInactive();

    /// @notice Thrown when trying to reactivate an already active institution
    error InstitutionAlreadyActive();

    /// @notice Thrown when the registrar does not belong to the specified institution
    error RegistrarNotInInstitution();

    /// @notice Thrown when trying to add a registrar who is already active
    error RegistrarAlreadyActive();

    /// @notice Thrown when an invalid address (zero address) is provided
    error InvalidAddress();

    /// @notice Thrown when the institution name is empty
    error InstitutionNameEmpty();

    // ═══════════════════════════════════════════════════════════════════════
    //                           MODIFIERS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Restricts function access to active registrars only
    modifier onlyRegistrar() {
        if (!registrars[msg.sender].active) revert NotActiveRegistrar();
        _;
    }

    /// @notice Restricts function access to the admin of the specified institution
    modifier onlyInstitutionAdmin(uint16 institutionId) {
        if (institutions[institutionId].admin != msg.sender) revert NotInstitutionAdmin();
        if (!institutions[institutionId].active) revert InstitutionNotActive();
        _;
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                          CONSTRUCTOR
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Initializes the manager and sets the contract owner
    /// @param initialOwner Address that will own this contract (should be a multisig wallet)
    constructor(address initialOwner) Ownable(initialOwner) {}

    // ═══════════════════════════════════════════════════════════════════════
    //                    OWNER FUNCTIONS (Phase 1 & 2)
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Register a new medical institution (Owner only)
    /// @param name Human-readable institution name
    /// @param admin Address of the institution's admin (should be multisig for production)
    /// @return id The assigned institution ID
    function registerInstitution(string calldata name, address admin)
        external
        onlyOwner
        returns (uint16)
    {
        if (bytes(name).length == 0) revert InstitutionNameEmpty();
        if (admin == address(0)) revert InvalidAddress();

        uint16 id = nextInstitutionId++;
        institutions[id] = Institution({name: name, admin: admin, active: true, registrarCount: 0});

        emit InstitutionRegistered(id, name, admin);
        return id;
    }

    /// @notice Deactivate an institution and all its registrars lose minting ability
    /// @dev Registrars are NOT individually removed — the institution's `active` flag
    ///      is checked on every `onlyRegistrar` call via the institution check in mint.
    /// @param id The institution ID to deactivate
    function deactivateInstitution(uint16 id) external onlyOwner {
        _requireInstitutionExists(id);
        if (!institutions[id].active) revert InstitutionAlreadyInactive();

        institutions[id].active = false;
        emit InstitutionDeactivated(id);
    }

    /// @notice Reactivate a previously deactivated institution
    /// @param id The institution ID to reactivate
    function reactivateInstitution(uint16 id) external onlyOwner {
        _requireInstitutionExists(id);
        if (institutions[id].active) revert InstitutionAlreadyActive();

        institutions[id].active = true;
        emit InstitutionReactivated(id);
    }

    /// @notice Update the admin address for an institution (Owner only)
    /// @param id The institution ID
    /// @param newAdmin The new admin address
    function updateInstitutionAdmin(uint16 id, address newAdmin) external onlyOwner {
        _requireInstitutionExists(id);
        if (newAdmin == address(0)) revert InvalidAddress();

        address oldAdmin = institutions[id].admin;
        institutions[id].admin = newAdmin;

        emit InstitutionAdminUpdated(id, oldAdmin, newAdmin);
    }

    /// @notice Owner directly adds a registrar (Phase 1 convenience, bypasses institution admin)
    /// @param registrar The registrar's wallet address
    /// @param institutionId The institution the registrar belongs to
    function ownerAddRegistrar(address registrar, uint16 institutionId) external onlyOwner {
        _addRegistrar(registrar, institutionId);
    }

    /// @notice Owner directly removes a registrar
    /// @param registrar The registrar's wallet address
    /// @param institutionId The institution the registrar belongs to
    function ownerRemoveRegistrar(address registrar, uint16 institutionId) external onlyOwner {
        _removeRegistrar(registrar, institutionId);
    }

    /// @notice Emergency pause — halts all registrar actions
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Unpause — resumes normal operations
    function unpause() external onlyOwner {
        _unpause();
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                INSTITUTION ADMIN FUNCTIONS (Phase 2)
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Institution admin adds a registrar under their institution
    /// @param registrar The registrar's wallet address
    /// @param institutionId The institution ID (must match caller's admin role)
    function addRegistrar(address registrar, uint16 institutionId)
        external
        onlyInstitutionAdmin(institutionId)
    {
        _addRegistrar(registrar, institutionId);
    }

    /// @notice Institution admin removes a registrar from their institution
    /// @param registrar The registrar's wallet address
    /// @param institutionId The institution ID (must match caller's admin role)
    function removeRegistrar(address registrar, uint16 institutionId)
        external
        onlyInstitutionAdmin(institutionId)
    {
        _removeRegistrar(registrar, institutionId);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                        VIEW FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Check if an address is an active registrar
    /// @param addr The address to check
    /// @return True if the address is an active registrar in an active institution
    function isRegistrar(address addr) external view returns (bool) {
        RegistrarInfo storage info = registrars[addr];
        return info.active && institutions[info.institutionId].active;
    }

    /// @notice Get the institution ID for a registrar
    /// @param registrar The registrar's address
    /// @return institutionId The institution ID (0 if not a registrar)
    function getRegistrarInstitution(address registrar) external view returns (uint16) {
        return registrars[registrar].institutionId;
    }

    /// @notice Get institution details
    /// @param id The institution ID
    /// @return name Institution name
    /// @return admin Admin address
    /// @return active Whether active
    /// @return registrarCount Number of registrars
    function getInstitution(uint16 id)
        external
        view
        returns (string memory name, address admin, bool active, uint32 registrarCount)
    {
        _requireInstitutionExists(id);
        Institution storage inst = institutions[id];
        return (inst.name, inst.admin, inst.active, inst.registrarCount);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                       INTERNAL HELPERS
    // ═══════════════════════════════════════════════════════════════════════

    /// @dev Internal logic for adding a registrar
    function _addRegistrar(address registrar, uint16 institutionId) internal {
        if (registrar == address(0)) revert InvalidAddress();
        _requireInstitutionExists(institutionId);
        if (!institutions[institutionId].active) revert InstitutionNotActive();
        if (registrars[registrar].active) revert RegistrarAlreadyActive();

        registrars[registrar] = RegistrarInfo({institutionId: institutionId, active: true});
        institutions[institutionId].registrarCount++;

        emit RegistrarAdded(registrar, institutionId);
    }

    /// @dev Internal logic for removing a registrar
    function _removeRegistrar(address registrar, uint16 institutionId) internal {
        if (registrars[registrar].institutionId != institutionId) revert RegistrarNotInInstitution();
        if (!registrars[registrar].active) revert NotActiveRegistrar();

        registrars[registrar].active = false;
        institutions[institutionId].registrarCount--;

        emit RegistrarRemoved(registrar, institutionId);
    }

    /// @dev Reverts if the institution ID does not correspond to an existing institution
    function _requireInstitutionExists(uint16 id) internal view {
        if (bytes(institutions[id].name).length == 0) revert InstitutionNotFound();
    }
}
