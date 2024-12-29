// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract VaccineRegistry is Ownable {
    struct VaccineType {
        string name;
        string manufacturer;
        uint256 requiredDoses;
        bool isActive;
    }

    uint256 private _typeIdCounter;
    mapping(uint256 => VaccineType) private _types;

    event VaccineTypeRegistered(uint256 indexed typeId, string name);
    event VaccineTypeDeactivated(uint256 indexed typeId);
    event VaccineTypeReactivated(uint256 indexed typeId);

    constructor() Ownable(msg.sender) {}

    function registerVaccineType(
        string calldata name,
        string calldata manufacturer,
        uint256 requiredDoses
    ) external onlyOwner returns (uint256) {
        require(bytes(name).length > 0, "Empty name");
        require(requiredDoses > 0, "Zero doses");
        _typeIdCounter++;
        uint256 typeId = _typeIdCounter;
        _types[typeId] = VaccineType({
            name: name,
            manufacturer: manufacturer,
            requiredDoses: requiredDoses,
            isActive: true
        });
        emit VaccineTypeRegistered(typeId, name);
        return typeId;
    }

    function deactivateType(uint256 typeId) external onlyOwner {
        require(_types[typeId].isActive, "Already inactive");
        _types[typeId].isActive = false;
        emit VaccineTypeDeactivated(typeId);
    }

    function reactivateType(uint256 typeId) external onlyOwner {
        require(!_types[typeId].isActive, "Already active");
        _types[typeId].isActive = true;
        emit VaccineTypeReactivated(typeId);
    }

}
