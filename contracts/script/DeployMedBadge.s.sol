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

}
}
