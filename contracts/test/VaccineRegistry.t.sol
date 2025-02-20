// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../src/VaccineRegistry.sol";

/// @title VaccineRegistryTest — Unit tests for the VaccineRegistry contract
contract VaccineRegistryTest is Test {
    VaccineRegistry public registry;
    address public owner = address(0x1);
    address public nonOwner = address(0x2);

    function setUp() public {
        vm.prank(owner);
        registry = new VaccineRegistry(owner);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                        addVaccineType
    // ═══════════════════════════════════════════════════════════════════════

    function test_addVaccineType_success() public {
        vm.prank(owner);
        uint16 id = registry.addVaccineType(
            "DTaP",
            "Diphtheria, Tetanus, Acellular Pertussis",
            5,
            false
        );

        assertEq(id, 0);
        (
            string memory name,
            string memory fullName,
            uint8 maxDoses,
            bool requiresBooster,
            bool active
        ) = registry.getVaccineType(0);
        assertEq(name, "DTaP");
        assertEq(fullName, "Diphtheria, Tetanus, Acellular Pertussis");
        assertEq(maxDoses, 5);
        assertFalse(requiresBooster);
        assertTrue(active);
    }

    function test_addVaccineType_withBooster() public {
        vm.prank(owner);
        uint16 id = registry.addVaccineType("COVID-19", "SARS-CoV-2", 5, true);

        (, , , bool requiresBooster, ) = registry.getVaccineType(id);
        assertTrue(requiresBooster);
    }

    function test_addVaccineType_incrementsId() public {
        vm.startPrank(owner);
        uint16 id0 = registry.addVaccineType("A", "Vaccine A", 1, false);
        uint16 id1 = registry.addVaccineType("B", "Vaccine B", 2, false);
        uint16 id2 = registry.addVaccineType("C", "Vaccine C", 3, true);
        vm.stopPrank();

        assertEq(id0, 0);
        assertEq(id1, 1);
        assertEq(id2, 2);
        assertEq(registry.nextVaccineId(), 3);
    }

    function test_addVaccineType_emitsEvent() public {
        vm.prank(owner);
        vm.expectEmit(true, false, false, true);
        emit VaccineRegistry.VaccineTypeAdded(0, "MMR", 2, false);
        registry.addVaccineType("MMR", "Measles, Mumps, Rubella", 2, false);
    }

    function test_addVaccineType_revert_notOwner() public {
        vm.prank(nonOwner);
        vm.expectRevert(
            abi.encodeWithSignature(
                "OwnableUnauthorizedAccount(address)",
                nonOwner
            )
        );
        registry.addVaccineType("Test", "Test Vaccine", 1, false);
    }

    function test_addVaccineType_revert_zeroDoses() public {
        vm.prank(owner);
        vm.expectRevert(VaccineRegistry.MaxDosesMustBePositive.selector);
        registry.addVaccineType("Bad", "Bad Vaccine", 0, false);
    }

    function test_addVaccineType_revert_emptyName() public {
        vm.prank(owner);
        vm.expectRevert(VaccineRegistry.VaccineNameEmpty.selector);
        registry.addVaccineType("", "Full Name", 1, false);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                     deactivateVaccineType
    // ═══════════════════════════════════════════════════════════════════════

    function test_deactivateVaccineType_success() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType("DTaP", "Full", 5, false);
        registry.deactivateVaccineType(id);
        vm.stopPrank();

        (, , , , bool active) = registry.getVaccineType(id);
        assertFalse(active);
    }

    function test_deactivateVaccineType_emitsEvent() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType("DTaP", "Full", 5, false);

        vm.expectEmit(true, false, false, false);
        emit VaccineRegistry.VaccineTypeDeactivated(0);
        registry.deactivateVaccineType(id);
        vm.stopPrank();
    }

    function test_deactivateVaccineType_revert_alreadyInactive() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType("X", "X", 1, false);
        registry.deactivateVaccineType(id);

}
}
