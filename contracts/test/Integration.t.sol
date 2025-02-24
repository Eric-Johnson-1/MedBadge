// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../src/MedBadgeSBT.sol";
import "../src/VaccineRegistry.sol";
import "../src/RegistrarManager.sol";

/// @title IntegrationTest — End-to-end cross-contract integration tests
/// @notice Simulates the full lifecycle: deploy → seed → register institution → add registrar → mint → revoke → reinstate
contract IntegrationTest is Test {
    MedBadgeSBT public sbt;
    VaccineRegistry public registry;
    RegistrarManager public manager;

    address public owner = address(0x1);
    address public hospitalAdmin = address(0x2);
    address public registrarA = address(0x3);
    address public registrarB = address(0x4);
    address public patient1 = address(0x5);
    address public patient2 = address(0x6);
    address public verifier = address(0x7);

    function setUp() public {
        vm.startPrank(owner);

        // Deploy all contracts
        registry = new VaccineRegistry(owner);
        manager = new RegistrarManager(owner);
        sbt = new MedBadgeSBT(address(registry), address(manager));

        // Seed CDC vaccine types
        registry.addVaccineType("DTaP", "Diphtheria, Tetanus, Acellular Pertussis", 5, false);
        registry.addVaccineType("MMR", "Measles, Mumps, Rubella", 2, false);
        registry.addVaccineType("COVID-19", "SARS-CoV-2", 5, true);

        // Register a hospital with its admin
        uint16 hospitalId = manager.registerInstitution("City General Hospital", hospitalAdmin);

        // Hospital admin manages registrars
        vm.stopPrank();
        vm.startPrank(hospitalAdmin);
        manager.addRegistrar(registrarA, hospitalId);
        manager.addRegistrar(registrarB, hospitalId);
        vm.stopPrank();
    }

    /// @notice Full lifecycle: mint multiple doses → verify → revoke → reinstate
    function test_fullLifecycle() public {
        // === Step 1: Registrar A mint DTaP dose 1 for patient 1 ===
        vm.prank(registrarA);
        uint256 token0 = sbt.mintVaccination(patient1, 0, 1, 0, "ipfs://DTaP-1");

        assertEq(sbt.ownerOf(token0), patient1);
        assertTrue(sbt.isRecordValid(token0));
        assertTrue(sbt.locked(token0));

        // === Step 2: Registrar B mint MMR dose 1 for patient 1 ===
        vm.prank(registrarB);
        uint256 token1 = sbt.mintVaccination(patient1, 1, 1, 0, "ipfs://MMR-1");

        assertEq(sbt.ownerOf(token1), patient1);

        // === Step 3: Registrar A mint COVID-19 dose 1 with expiration for patient 2 ===
        uint48 covidExpiry = uint48(block.timestamp + 180 days);
        vm.prank(registrarA);
        uint256 token2 = sbt.mintVaccination(patient2, 2, 1, covidExpiry, "ipfs://COVID-1");

        assertTrue(sbt.isRecordValid(token2));

        // === Step 4: Verify record data from verifier's perspective ===
        (uint16 vType, uint8 dose, uint48 ts, uint48 expTs, address reg, MedBadgeSBT.RecordStatus status) =
            sbt.getRecord(token0);
        assertEq(vType, 0); // DTaP
        assertEq(dose, 1);
        assertGt(ts, 0);
        assertEq(expTs, 0); // No expiration
        assertEq(reg, registrarA);
        assertEq(uint8(status), uint8(MedBadgeSBT.RecordStatus.Active));

        // === Step 5: Transfer must fail (SBT) ===
        vm.prank(patient1);
        vm.expectRevert(MedBadgeSBT.SBTTransferNotAllowed.selector);
        sbt.transferFrom(patient1, patient2, token0);

        // === Step 6: Registrar A realizes they entered wrong info → revoke ===
        vm.prank(registrarA);
        sbt.revokeRecord(token0, "Wrong vaccine type - should have been IPV");

        assertFalse(sbt.isRecordValid(token0));

        // === Step 7: Owner reinstates the record (upon review, it was correct after all) ===
        vm.prank(owner);
        sbt.reinstateRecord(token0);

        assertTrue(sbt.isRecordValid(token0));

        // === Step 8: COVID record expires ===
        vm.warp(block.timestamp + 181 days);
        assertFalse(sbt.isRecordValid(token2));

        // === Step 9: Total supply check ===
        assertEq(sbt.totalSupply(), 3);
    }

    /// @notice Test institution deactivation cascading effect
    function test_institutionDeactivation_blocksRegistrars() public {
        // Registrars can mint before deactivation
        vm.prank(registrarA);
        sbt.mintVaccination(patient1, 0, 1, 0, "ipfs://before");

        // Owner deactivates the hospital
        vm.prank(owner);
        manager.deactivateInstitution(1);

        // Registrars should now be blocked from minting
        vm.prank(registrarA);
        vm.expectRevert(RegistrarManager.NotActiveRegistrar.selector);
        sbt.mintVaccination(patient1, 0, 2, 0, "ipfs://after");

        // Owner reactivates
        vm.prank(owner);
        manager.reactivateInstitution(1);

        // Registrars can mint again
        vm.prank(registrarA);
        sbt.mintVaccination(patient1, 0, 2, 0, "ipfs://restored");

        assertEq(sbt.totalSupply(), 2);
    }

    /// @notice Test registrar removal stops their minting ability
    function test_registrarRemoval_blocksMinting() public {
        // Remove registrar B
        vm.prank(hospitalAdmin);
        manager.removeRegistrar(registrarB, 1);

        // Registrar B can no longer mint
        vm.prank(registrarB);
        vm.expectRevert(RegistrarManager.NotActiveRegistrar.selector);
        sbt.mintVaccination(patient1, 0, 1, 0, "ipfs://meta");

        // Registrar A is unaffected
        vm.prank(registrarA);
        sbt.mintVaccination(patient1, 0, 1, 0, "ipfs://meta");
    }

    /// @notice Test deactivating a vaccine type prevents new minting
    function test_vaccineDeactivation_blocksMinting() public {
        // Deactivate DTaP
        vm.prank(owner);
        registry.deactivateVaccineType(0);

        // Minting DTaP should fail
        vm.prank(registrarA);
        vm.expectRevert(MedBadgeSBT.InvalidVaccineOrDose.selector);
        sbt.mintVaccination(patient1, 0, 1, 0, "ipfs://meta");

        // Minting MMR should still work
        vm.prank(registrarA);
        sbt.mintVaccination(patient1, 1, 1, 0, "ipfs://meta");
    }

    /// @notice Batch revoke scenario — simulating a vaccine recall
    function test_vaccineRecall_batchRevoke() public {
        // Mint 5 doses of COVID-19 for different patients
        vm.startPrank(registrarA);
        uint256[] memory tokens = new uint256[](5);
        for (uint256 i = 0; i < 5; i++) {
            address p = address(uint160(0x100 + i));
            tokens[i] = sbt.mintVaccination(p, 2, 1, uint48(block.timestamp + 365 days), "ipfs://covid");
        }
        vm.stopPrank();

        // Simulate a vaccine batch recall — owner batch revokes all
        vm.prank(owner);
        sbt.batchRevokeRecords(tokens, "Vaccine batch #XJ472 recalled by manufacturer");

        // Verify all records are revoked
        for (uint256 i = 0; i < 5; i++) {
            assertFalse(sbt.isRecordValid(tokens[i]));
            assertEq(sbt.revocationReason(tokens[i]), "Vaccine batch #XJ472 recalled by manufacturer");
        }
    }

    /// @notice Emergency pause halts all operations
    function test_emergencyPause() public {
        vm.prank(owner);
        manager.pause();

        vm.prank(registrarA);
        vm.expectRevert("MedBadgeSBT: paused");
        sbt.mintVaccination(patient1, 0, 1, 0, "ipfs://meta");

        // Unpause
        vm.prank(owner);
        manager.unpause();

        // Now minting works again
        vm.prank(registrarA);
        sbt.mintVaccination(patient1, 0, 1, 0, "ipfs://meta");
    }
}
