// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract RegistrarManager is Ownable {
    struct Institution {
        string name;
        string country;
        bool isActive;
        address admin;
    }
    uint256 private _institutionIdCounter;
    mapping(uint256 => Institution) private _institutions;
    mapping(address => bool) private _registrars;
    mapping(address => uint256) private _registrarInstitution;

    event InstitutionRegistered(uint256 indexed id, string name);
    event RegistrarAuthorized(address indexed registrar, uint256 indexed institutionId);
    event RegistrarRevoked(address indexed registrar);

    constructor() Ownable(msg.sender) {}

    function registerInstitution(string calldata name, string calldata country, address admin) external onlyOwner returns (uint256) {
        require(bytes(name).length > 0, "Empty name");
        _institutionIdCounter++;
        _institutions[_institutionIdCounter] = Institution(name, country, true, admin);
        emit InstitutionRegistered(_institutionIdCounter, name);
        return _institutionIdCounter;
    }

    function authorizeRegistrar(address registrar, uint256 institutionId) external {
        require(_institutions[institutionId].isActive, "Inactive institution");
        require(msg.sender == _institutions[institutionId].admin || msg.sender == owner(), "Not authorized");
        _registrars[registrar] = true;
        _registrarInstitution[registrar] = institutionId;
        emit RegistrarAuthorized(registrar, institutionId);
    }

}
