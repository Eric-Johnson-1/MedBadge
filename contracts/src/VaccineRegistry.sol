// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable2Step.sol";

/// @title VaccineRegistry — On-chain extensible vaccine type registry
/// @notice Allows the admin to dynamically add, deactivate, and reactivate vaccine types
///         without requiring a contract upgrade. Each vaccine type defines a name, full name,
///         maximum recommended doses, and whether it requires periodic boosters.
/// @dev Vaccine IDs are sequential uint16, supporting up to 65,535 vaccine types.
///      Deactivation does NOT delete data — historical integrity is preserved.
contract VaccineRegistry is Ownable2Step {
    // ═══════════════════════════════════════════════════════════════════════
    //                              TYPES
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Data structure for a registered vaccine type
    /// @param name Short abbreviation (e.g., "DTaP")
    /// @param fullName Full scientific name (e.g., "Diphtheria, Tetanus, Acellular Pertussis")
    /// @param maxDoses Maximum recommended number of doses for this vaccine
    /// @param requiresBooster Whether the vaccine requires periodic booster shots (e.g., COVID-19, Influenza)
    /// @param active Whether this vaccine type is currently enabled for new vaccinations
    struct VaccineType {
        string name;
        string fullName;
        uint8 maxDoses;
        bool requiresBooster;
        bool active;
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                            STATE
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Auto-incrementing ID counter for vaccine types
    uint16 public nextVaccineId;

    /// @notice Mapping from vaccine ID to its type information
    mapping(uint16 => VaccineType) public vaccines;

    // ═══════════════════════════════════════════════════════════════════════
    //                            EVENTS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Emitted when a new vaccine type is registered
    /// @param id The assigned vaccine type ID
    /// @param name Short abbreviation of the vaccine
    /// @param maxDoses Maximum recommended doses
    /// @param requiresBooster Whether booster shots are needed
    event VaccineTypeAdded(uint16 indexed id, string name, uint8 maxDoses, bool requiresBooster);

    /// @notice Emitted when a vaccine type is deactivated
    /// @param id The vaccine type ID being deactivated
    event VaccineTypeDeactivated(uint16 indexed id);

    /// @notice Emitted when a previously deactivated vaccine type is reactivated
    /// @param id The vaccine type ID being reactivated
    event VaccineTypeReactivated(uint16 indexed id);

    // ═══════════════════════════════════════════════════════════════════════
    //                            ERRORS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Thrown when maxDoses is set to zero
    error MaxDosesMustBePositive();

    /// @notice Thrown when trying to deactivate an already inactive vaccine
    error VaccineAlreadyInactive();

    /// @notice Thrown when trying to reactivate an already active vaccine
    error VaccineAlreadyActive();

    /// @notice Thrown when referencing a vaccine type that does not exist
    error VaccineTypeNotFound();

    /// @notice Thrown when vaccine name is empty
    error VaccineNameEmpty();

    // ═══════════════════════════════════════════════════════════════════════
    //                          CONSTRUCTOR
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Initializes the registry and sets the contract owner
    /// @param initialOwner Address that will own this registry (should be a multisig)
    constructor(address initialOwner) Ownable(initialOwner) {}

    // ═══════════════════════════════════════════════════════════════════════
    //                        ADMIN FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Register a new vaccine type in the on-chain registry
    /// @param name Short abbreviation (e.g., "DTaP", "MMR", "COVID-19")
    /// @param fullName Full scientific name
    /// @param maxDoses Maximum recommended number of doses (must be > 0)
    /// @param requiresBooster Whether this vaccine requires periodic booster shots
    /// @return id The assigned vaccine type ID
    function addVaccineType(
        string calldata name,
        string calldata fullName,
        uint8 maxDoses,
        bool requiresBooster
    ) external onlyOwner returns (uint16) {
        if (bytes(name).length == 0) revert VaccineNameEmpty();
        if (maxDoses == 0) revert MaxDosesMustBePositive();

        uint16 id = nextVaccineId++;
        vaccines[id] = VaccineType({
            name: name,
            fullName: fullName,
            maxDoses: maxDoses,
            requiresBooster: requiresBooster,
            active: true
        });

        emit VaccineTypeAdded(id, name, maxDoses, requiresBooster);
        return id;
    }

    /// @notice Deactivate a vaccine type (does NOT delete — preserves historical data integrity)
    /// @param id The vaccine type ID to deactivate
    function deactivateVaccineType(uint16 id) external onlyOwner {
        _requireExists(id);
        if (!vaccines[id].active) revert VaccineAlreadyInactive();

        vaccines[id].active = false;
        emit VaccineTypeDeactivated(id);
    }

    /// @notice Reactivate a previously deactivated vaccine type
    /// @param id The vaccine type ID to reactivate
    function reactivateVaccineType(uint16 id) external onlyOwner {
        _requireExists(id);
        if (vaccines[id].active) revert VaccineAlreadyActive();

        vaccines[id].active = true;
        emit VaccineTypeReactivated(id);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                        VIEW FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════════

    /// @notice Validate whether a vaccination (vaccine type + dose number) is legitimate
    /// @param vaccineTypeId The vaccine type ID to check
    /// @param dose The dose number (1-indexed) to validate
    /// @return valid True if the vaccine type is active and the dose is within the allowed range
    function isValidVaccination(uint16 vaccineTypeId, uint8 dose) external view returns (bool valid) {
        VaccineType storage v = vaccines[vaccineTypeId];
        return v.active && dose >= 1 && dose <= v.maxDoses;
    }

    /// @notice Get the full details of a registered vaccine type
    /// @param id The vaccine type ID
    /// @return name Short abbreviation
    /// @return fullName Full scientific name
    /// @return maxDoses Maximum recommended doses
    /// @return requiresBooster Whether booster shots are needed
    /// @return active Whether the vaccine type is currently enabled
    function getVaccineType(uint16 id)
        external
        view
        returns (string memory name, string memory fullName, uint8 maxDoses, bool requiresBooster, bool active)
    {
        _requireExists(id);
        VaccineType storage v = vaccines[id];
        return (v.name, v.fullName, v.maxDoses, v.requiresBooster, v.active);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                       INTERNAL HELPERS
    // ═══════════════════════════════════════════════════════════════════════

    /// @dev Reverts if the vaccine type ID does not correspond to a registered vaccine
    function _requireExists(uint16 id) internal view {
        if (bytes(vaccines[id].name).length == 0) revert VaccineTypeNotFound();
    }
}
