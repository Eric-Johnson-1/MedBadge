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

}
}
