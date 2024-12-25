// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title MedBadge
 * @notice Soulbound vaccination record token (ERC-5192)
 * @dev Non-transferable ERC-721 for vaccination records
 */
contract MedBadge is ERC721, AccessControl, Pausable {
    bytes32 public constant REGISTRAR_ROLE = keccak256("REGISTRAR_ROLE");

    struct VaccinationRecord {
        string vaccineType;
        uint256 timestamp;
        uint256 expirationDate;
        string metadataURI;
        bool isRevoked;
    }

    uint256 private _tokenIdCounter;
    mapping(uint256 => VaccinationRecord) private _records;
    mapping(uint256 => bool) private _locked;

    event Locked(uint256 tokenId);
    event VaccinationRecorded(uint256 indexed tokenId, address indexed recipient, string vaccineType);
    event RecordRevoked(uint256 indexed tokenId);
    event RecordReinstated(uint256 indexed tokenId);

    constructor() ERC721("MedBadge", "MBDG") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(REGISTRAR_ROLE, msg.sender);
    }
}
