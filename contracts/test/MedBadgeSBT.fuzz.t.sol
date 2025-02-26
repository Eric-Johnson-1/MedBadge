// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../src/MedBadgeSBT.sol";
import "../src/VaccineRegistry.sol";
import "../src/RegistrarManager.sol";

/// @title MedBadgeSBTFuzzTest — Fuzz tests for boundary conditions and invariants
contract MedBadgeSBTFuzzTest is Test {
    MedBadgeSBT public sbt;
    VaccineRegistry public registry;
    RegistrarManager public manager;

    address public owner = address(0x1);
    address public registrar = address(0x3);

    uint16 public dtapId;

    function setUp() public {
        vm.startPrank(owner);
        registry = new VaccineRegistry(owner);
        manager = new RegistrarManager(owner);
        sbt = new MedBadgeSBT(address(registry), address(manager));

        dtapId = registry.addVaccineType("DTaP", "Full", 5, false);

        uint16 instId = manager.registerInstitution("Hospital", owner);
        manager.ownerAddRegistrar(registrar, instId);
        vm.stopPrank();
    }

    /// @notice Fuzz: any valid dose (1–5) for DTaP should succeed
    function testFuzz_mint_validDose(uint8 dose) public {
        vm.assume(dose >= 1 && dose <= 5);

        address vaccinee = address(uint160(uint256(keccak256(abi.encodePacked(dose)))));
        vm.assume(vaccinee != address(0));

        vm.prank(registrar);
        uint256 tokenId = sbt.mintVaccination(vaccinee, dtapId, dose, 0, "ipfs://fuzz");

        (uint16 vId, uint8 d, , , , ) = sbt.getRecord(tokenId);
        assertEq(vId, dtapId);
        assertEq(d, dose);
    }

    /// @notice Fuzz: any dose outside 1–5 should revert for DTaP
    function testFuzz_mint_invalidDose(uint8 dose) public {
        vm.assume(dose == 0 || dose > 5);

        vm.prank(registrar);
        vm.expectRevert(MedBadgeSBT.InvalidVaccineOrDose.selector);
        sbt.mintVaccination(address(0x99), dtapId, dose, 0, "ipfs://fuzz");
    }

    /// @notice Fuzz: future expiration timestamps should always succeed
    function testFuzz_mint_futureExpiration(uint48 expirationOffset) public {
        vm.assume(expirationOffset > 0 && expirationOffset < type(uint48).max - uint48(block.timestamp));

        uint48 expiration = uint48(block.timestamp) + expirationOffset;

        vm.prank(registrar);
        uint256 tokenId = sbt.mintVaccination(address(0x99), dtapId, 1, expiration, "ipfs://fuzz");

        (, , , uint48 exp, , ) = sbt.getRecord(tokenId);
        assertEq(exp, expiration);
    }

    /// @notice Fuzz: SBT should NEVER be transferable regardless of addresses
    function testFuzz_transferAlwaysReverts(address to) public {
        vm.assume(to != address(0));

        vm.prank(registrar);
        uint256 tokenId = sbt.mintVaccination(address(0x99), dtapId, 1, 0, "ipfs://fuzz");

        vm.prank(address(0x99));
        vm.expectRevert(MedBadgeSBT.SBTTransferNotAllowed.selector);
        sbt.transferFrom(address(0x99), to, tokenId);
    }

    /// @notice Fuzz: locked() should always return true for any valid token
    function testFuzz_alwaysLocked(uint8 dose) public {
        vm.assume(dose >= 1 && dose <= 5);

        vm.prank(registrar);
        uint256 tokenId = sbt.mintVaccination(address(0x99), dtapId, dose, 0, "ipfs://fuzz");

        assertTrue(sbt.locked(tokenId));
    }

    /// @notice Fuzz: revoke then reinstate should restore Active status
    function testFuzz_revokeAndReinstate(uint256 randomSeed) public {
        vm.prank(registrar);
        uint256 tokenId = sbt.mintVaccination(address(0x99), dtapId, 1, 0, "ipfs://fuzz");

        // Build a reason string from the seed
        string memory reason = string(abi.encodePacked("Reason:", vm.toString(randomSeed)));

        vm.prank(registrar);
        sbt.revokeRecord(tokenId, reason);

        (, , , , , MedBadgeSBT.RecordStatus status) = sbt.getRecord(tokenId);
        assertEq(uint8(status), uint8(MedBadgeSBT.RecordStatus.Revoked));

        vm.prank(owner);
        sbt.reinstateRecord(tokenId);

        (, , , , , status) = sbt.getRecord(tokenId);
        assertEq(uint8(status), uint8(MedBadgeSBT.RecordStatus.Active));
    }
}
