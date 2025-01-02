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

    function mintVaccination(
        address recipient,
        string calldata vaccineType,
        uint256 expirationDate,
        string calldata metadataURI
    ) external onlyRole(REGISTRAR_ROLE) whenNotPaused returns (uint256) {
        require(recipient != address(0), "Zero address");
        require(bytes(vaccineType).length > 0, "Empty vaccine type");
        require(expirationDate > block.timestamp, "Invalid expiration");
        require(bytes(metadataURI).length > 0, "Empty metadata URI");

        _tokenIdCounter++;
        uint256 tokenId = _tokenIdCounter;
        _safeMint(recipient, tokenId);
        _locked[tokenId] = true;

        _records[tokenId] = VaccinationRecord({
            vaccineType: vaccineType,
            timestamp: block.timestamp,
            expirationDate: expirationDate,
            metadataURI: metadataURI,
            isRevoked: false
        });

        emit Locked(tokenId);
        emit VaccinationRecorded(tokenId, recipient, vaccineType);
        return tokenId;
    }

    function getRecord(uint256 tokenId) external view returns (VaccinationRecord memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return _records[tokenId];
    }

    function revoke(uint256 tokenId) external onlyRole(REGISTRAR_ROLE) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        require(!_records[tokenId].isRevoked, "Already revoked");
        _records[tokenId].isRevoked = true;
        emit RecordRevoked(tokenId);
    }

    function reinstate(uint256 tokenId) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        require(_records[tokenId].isRevoked, "Not revoked");
        _records[tokenId].isRevoked = false;
        emit RecordReinstated(tokenId);
    }

    function batchRevoke(uint256[] calldata tokenIds) external onlyRole(REGISTRAR_ROLE) {
        for (uint256 i = 0; i < tokenIds.length; i++) {
            if (_ownerOf(tokenIds[i]) != address(0) && !_records[tokenIds[i]].isRevoked) {
                _records[tokenIds[i]].isRevoked = true;
                emit RecordRevoked(tokenIds[i]);
            }
        }
    }

    function locked(uint256 tokenId) external view returns (bool) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return _locked[tokenId];
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address) {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            revert("SBT: transfer not allowed");
        }
        return super._update(to, tokenId, auth);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, AccessControl) returns (bool) {
        return interfaceId == 0xb45a3c0e || super.supportsInterface(interfaceId);
    }

    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) { _pause(); }
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) { _unpause(); }
}
