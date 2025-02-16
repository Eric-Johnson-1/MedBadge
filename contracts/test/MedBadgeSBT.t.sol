// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../src/MedBadgeSBT.sol";
import "../src/VaccineRegistry.sol";
import "../src/RegistrarManager.sol";

/// @title MedBadgeSBTTest — Core unit tests for the MedBadge SBT contract
contract MedBadgeSBTTest is Test {
    MedBadgeSBT public sbt;
    VaccineRegistry public registry;
    RegistrarManager public manager;

    address public owner = address(0x1);
    address public instAdmin = address(0x2);
    address public registrar = address(0x3);
    address public vaccinee = address(0x4);
    address public nobody = address(0x5);

    uint16 public instId;
    uint16 public dtapId;
    uint16 public mmrId;
    uint16 public covidId;

    function setUp() public {
        vm.startPrank(owner);

        // Deploy contracts
        registry = new VaccineRegistry(owner);
        manager = new RegistrarManager(owner);
        sbt = new MedBadgeSBT(address(registry), address(manager));

        // Seed vaccine types
        dtapId = registry.addVaccineType(
            "DTaP",
            "Diphtheria, Tetanus, Acellular Pertussis",
            5,
            false
        );
        mmrId = registry.addVaccineType(
            "MMR",
            "Measles, Mumps, Rubella",
            2,
            false
        );
        covidId = registry.addVaccineType("COVID-19", "SARS-CoV-2", 5, true);

        // Set up institution and registrar
        instId = manager.registerInstitution("Test Hospital", instAdmin);
        manager.ownerAddRegistrar(registrar, instId);

        vm.stopPrank();
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                         Mint Tests
    // ═══════════════════════════════════════════════════════════════════════

    function test_mint_success() public {
        vm.prank(registrar);
        uint256 tokenId = sbt.mintVaccination(
            vaccinee,
            dtapId,
            1,
            0,
            "ipfs://metadata1"
        );

        assertEq(tokenId, 0);
        assertEq(sbt.ownerOf(tokenId), vaccinee);

        (
            uint16 vaccineTypeId,
            uint8 dose,
            uint48 timestamp,
            uint48 expiration,
            address reg,
            MedBadgeSBT.RecordStatus status
        ) = sbt.getRecord(tokenId);
        assertEq(vaccineTypeId, dtapId);
        assertEq(dose, 1);
        assertGt(timestamp, 0);
        assertEq(expiration, 0);
        assertEq(reg, registrar);
        assertEq(uint8(status), uint8(MedBadgeSBT.RecordStatus.Active));
    }

    function test_mint_withExpiration() public {
        uint48 futureTime = uint48(block.timestamp + 365 days);

        vm.prank(registrar);
        uint256 tokenId = sbt.mintVaccination(
            vaccinee,
            covidId,
            1,
            futureTime,
            "ipfs://covid1"
        );

        (, , , uint48 expiration, , ) = sbt.getRecord(tokenId);
        assertEq(expiration, futureTime);
    }

    function test_mint_multipleDoses() public {
        vm.startPrank(registrar);
        uint256 t0 = sbt.mintVaccination(vaccinee, dtapId, 1, 0, "ipfs://d1");
        uint256 t1 = sbt.mintVaccination(vaccinee, dtapId, 2, 0, "ipfs://d2");
        uint256 t2 = sbt.mintVaccination(vaccinee, dtapId, 3, 0, "ipfs://d3");
        vm.stopPrank();

        assertEq(t0, 0);
        assertEq(t1, 1);
        assertEq(t2, 2);
        assertEq(sbt.totalSupply(), 3);
    }

    function test_mint_emitsEvents() public {
        vm.prank(registrar);

        vm.expectEmit(true, false, false, false);
        emit IERC5192.Locked(0);

        sbt.mintVaccination(vaccinee, dtapId, 1, 0, "ipfs://meta");
    }

    function test_mint_revert_notRegistrar() public {
        vm.prank(nobody);
        vm.expectRevert(RegistrarManager.NotActiveRegistrar.selector);
        sbt.mintVaccination(vaccinee, dtapId, 1, 0, "ipfs://meta");
    }

    function test_mint_revert_invalidVaccineType() public {
        vm.prank(registrar);
        vm.expectRevert(MedBadgeSBT.InvalidVaccineOrDose.selector);
        sbt.mintVaccination(vaccinee, 999, 1, 0, "ipfs://meta");
    }

    function test_mint_revert_invalidDose() public {
        vm.prank(registrar);
        vm.expectRevert(MedBadgeSBT.InvalidVaccineOrDose.selector);
        sbt.mintVaccination(vaccinee, dtapId, 6, 0, "ipfs://meta"); // DTaP max is 5
    }

    function test_mint_revert_zeroDose() public {
        vm.prank(registrar);
        vm.expectRevert(MedBadgeSBT.InvalidVaccineOrDose.selector);
        sbt.mintVaccination(vaccinee, dtapId, 0, 0, "ipfs://meta");
    }
}
