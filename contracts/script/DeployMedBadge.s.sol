// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Script.sol";
import "../src/VaccineRegistry.sol";
import "../src/RegistrarManager.sol";
import "../src/MedBadgeSBT.sol";

/// @title DeployMedBadge — Full deployment script for the MedBadge protocol
/// @notice Deploys VaccineRegistry, RegistrarManager, and MedBadgeSBT in sequence,
///         then seeds the VaccineRegistry with CDC-recommended vaccine types
///         and sets up an initial institution with a registrar for testing.
/// @dev Usage:
///      - Local Anvil:  forge script script/DeployMedBadge.s.sol --rpc-url http://localhost:8545 --broadcast
///      - Base Sepolia: forge script script/DeployMedBadge.s.sol --rpc-url $BASE_SEPOLIA_RPC_URL --broadcast --verify
contract DeployMedBadge is Script {
    /// @notice Main deployment entrypoint
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deployer address:", deployer);
        console.log("Chain ID:", block.chainid);

        vm.startBroadcast(deployerPrivateKey);

        // ─── 1. Deploy VaccineRegistry ───────────────────────────────────
        VaccineRegistry vaccineRegistry = new VaccineRegistry(deployer);
        console.log("VaccineRegistry deployed at:", address(vaccineRegistry));

        // ─── 2. Deploy RegistrarManager ──────────────────────────────────
        RegistrarManager registrarManager = new RegistrarManager(deployer);
        console.log("RegistrarManager deployed at:", address(registrarManager));

        // ─── 3. Deploy MedBadgeSBT ───────────────────────────────────────
        MedBadgeSBT medBadgeSBT = new MedBadgeSBT(
            address(vaccineRegistry),
            address(registrarManager)
        );
        console.log("MedBadgeSBT deployed at:", address(medBadgeSBT));

        // ─── 4. Seed VaccineRegistry with CDC-recommended vaccine types ──
        _seedVaccineTypes(vaccineRegistry);

        // ─── 5. Set up initial test institution and registrar ────────────
        //        (Only for testnet / development — remove for mainnet)
        if (block.chainid != 8453) {
            // Not Base Mainnet → set up test data
            _setupTestData(registrarManager, deployer);
        }

        vm.stopBroadcast();

        // ─── 6. Log deployment summary ───────────────────────────────────
        console.log("");
        console.log("=== Deployment Summary ===");
        console.log("VaccineRegistry:  ", address(vaccineRegistry));
        console.log("RegistrarManager: ", address(registrarManager));
        console.log("MedBadgeSBT:      ", address(medBadgeSBT));
        console.log("Total vaccines:   ", vaccineRegistry.nextVaccineId());
        console.log("==========================");
    }

    /// @dev Seeds the VaccineRegistry with CDC 2025 recommended immunization schedule
    function _seedVaccineTypes(VaccineRegistry registry) internal {
        // DTaP — Diphtheria, Tetanus, Acellular Pertussis (5 doses)
        registry.addVaccineType("DTaP", "Diphtheria, Tetanus, Acellular Pertussis", 5, false);

        // MMR — Measles, Mumps, Rubella (2 doses)
        registry.addVaccineType("MMR", "Measles, Mumps, Rubella", 2, false);

        // IPV — Inactivated Polio Vaccine (4 doses)
        registry.addVaccineType("IPV", "Inactivated Polio Vaccine", 4, false);

        // Hep B — Hepatitis B (3 doses)
        registry.addVaccineType("HepB", "Hepatitis B", 3, false);

        // Varicella — Chickenpox (2 doses)
        registry.addVaccineType("Varicella", "Varicella (Chickenpox)", 2, false);

        // COVID-19 — requires periodic boosters
        registry.addVaccineType("COVID-19", "SARS-CoV-2 (COVID-19)", 5, true);

        // Influenza — seasonal, requires annual booster
        registry.addVaccineType("Influenza", "Influenza (Seasonal Flu)", 1, true);

        // HPV — Human Papillomavirus (3 doses)
        registry.addVaccineType("HPV", "Human Papillomavirus", 3, false);

        console.log("Seeded", registry.nextVaccineId(), "vaccine types");
    }

    /// @dev Sets up an initial institution and registrar for testing purposes
    function _setupTestData(RegistrarManager manager, address deployer) internal {
        // Register a test institution with deployer as admin
        uint16 instId = manager.registerInstitution("MedBadge Test Hospital", deployer);
        console.log("Test institution registered with ID:", instId);

        // Add deployer as a registrar for testing
        manager.ownerAddRegistrar(deployer, instId);
        console.log("Deployer added as test registrar");
    }
}
