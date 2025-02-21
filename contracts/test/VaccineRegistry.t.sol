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

        vm.expectRevert(VaccineRegistry.VaccineAlreadyInactive.selector);
        registry.deactivateVaccineType(id);
        vm.stopPrank();
    }

    function test_deactivateVaccineType_revert_notExists() public {
        vm.prank(owner);
        vm.expectRevert(VaccineRegistry.VaccineTypeNotFound.selector);
        registry.deactivateVaccineType(99);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                     reactivateVaccineType
    // ═══════════════════════════════════════════════════════════════════════

    function test_reactivateVaccineType_success() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType("X", "X", 1, false);
        registry.deactivateVaccineType(id);
        registry.reactivateVaccineType(id);
        vm.stopPrank();

        (, , , , bool active) = registry.getVaccineType(id);
        assertTrue(active);
    }

    function test_reactivateVaccineType_revert_alreadyActive() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType("X", "X", 1, false);

        vm.expectRevert(VaccineRegistry.VaccineAlreadyActive.selector);
        registry.reactivateVaccineType(id);
        vm.stopPrank();
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                      isValidVaccination
    // ═══════════════════════════════════════════════════════════════════════

    function test_isValidVaccination_validDoses() public {
        vm.prank(owner);
        uint16 id = registry.addVaccineType("DTaP", "Full", 5, false);

        // Valid doses: 1 through 5
        assertTrue(registry.isValidVaccination(id, 1));
        assertTrue(registry.isValidVaccination(id, 3));
        assertTrue(registry.isValidVaccination(id, 5));
    }

    function test_isValidVaccination_invalidDose_zero() public {
        vm.prank(owner);
        uint16 id = registry.addVaccineType("DTaP", "Full", 5, false);

        // Dose 0 is invalid (1-indexed)
        assertFalse(registry.isValidVaccination(id, 0));
    }

    function test_isValidVaccination_invalidDose_exceeds() public {
        vm.prank(owner);
        uint16 id = registry.addVaccineType("MMR", "Full", 2, false);

        // Dose 3 exceeds maxDoses of 2
        assertFalse(registry.isValidVaccination(id, 3));
    }

    function test_isValidVaccination_inactiveVaccine() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType("X", "X", 3, false);
        registry.deactivateVaccineType(id);
        vm.stopPrank();

        // Deactivated vaccine should not be valid for new vaccinations
        assertFalse(registry.isValidVaccination(id, 1));
    }

    function test_isValidVaccination_nonExistentVaccine() public view {
        assertFalse(registry.isValidVaccination(999, 1));
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Event Verification
    // ═══════════════════════════════════════════════════════════════════════

    function test_reactivateVaccineType_emitsEvent() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType("Polio", "Poliomyelitis", 4, false);
        registry.deactivateVaccineType(id);

        vm.expectEmit(true, false, false, false);
        emit VaccineRegistry.VaccineTypeReactivated(id);
        registry.reactivateVaccineType(id);

        vm.stopPrank();
    }

    function test_deactivateVaccineType_emitsEvent_fullCheck() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType(
            "HPV",
            "Human Papillomavirus",
            3,
            false
        );

        vm.expectEmit(true, false, false, false);
        emit VaccineRegistry.VaccineTypeDeactivated(id);
        registry.deactivateVaccineType(id);

        vm.stopPrank();
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: View Function Reverts
    // ═══════════════════════════════════════════════════════════════════════

    function test_getVaccineType_revert_nonExistentId() public {
        vm.expectRevert(VaccineRegistry.VaccineTypeNotFound.selector);
        registry.getVaccineType(999);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Dose Boundary
    // ═══════════════════════════════════════════════════════════════════════

    function test_isValidVaccination_doseEqualsMaxDoses() public {
        vm.prank(owner);
        uint16 id = registry.addVaccineType(
            "TestVax",
            "Test Vaccine",
            3,
            false
        );

        // dose == maxDoses should be valid
        assertTrue(registry.isValidVaccination(id, 3));

        // dose > maxDoses should be invalid
        assertFalse(registry.isValidVaccination(id, 4));
    }

    function test_isValidVaccination_doseZero() public {
        vm.prank(owner);
        uint16 id = registry.addVaccineType(
            "TestVax2",
            "Test Vaccine 2",
            3,
            false
        );

        // dose 0 should be invalid
        assertFalse(registry.isValidVaccination(id, 0));
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Ownable2Step
    // ═══════════════════════════════════════════════════════════════════════

    function test_ownable2Step_transferOwnership() public {
        address newOwner = address(0x42);

        vm.prank(owner);
        registry.transferOwnership(newOwner);

        // Owner hasn't changed yet — pending transfer
        assertEq(registry.owner(), owner);

        // New owner accepts
        vm.prank(newOwner);
        registry.acceptOwnership();

        assertEq(registry.owner(), newOwner);
    }

    function test_ownable2Step_nonPendingOwner_cannotAccept() public {
        address newOwner = address(0x42);
        address impostor = address(0x99);

        vm.prank(owner);
        registry.transferOwnership(newOwner);

        // Impostor cannot accept
        vm.prank(impostor);
        vm.expectRevert(
            abi.encodeWithSignature(
                "OwnableUnauthorizedAccount(address)",
                impostor
            )
        );
        registry.acceptOwnership();
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Duplicate State Changes
    // ═══════════════════════════════════════════════════════════════════════

    function test_deactivateVaccineType_alreadyInactive_reverts() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType("Temp", "Temporary", 2, false);
        registry.deactivateVaccineType(id);

        vm.expectRevert(VaccineRegistry.VaccineAlreadyInactive.selector);
        registry.deactivateVaccineType(id);
        vm.stopPrank();
    }

    function test_reactivateVaccineType_alreadyActive_reverts() public {
        vm.startPrank(owner);
        uint16 id = registry.addVaccineType(
            "Active",
            "Already Active",
            2,
            false
        );

        vm.expectRevert(VaccineRegistry.VaccineAlreadyActive.selector);
        registry.reactivateVaccineType(id);
        vm.stopPrank();
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Sequential IDs
    // ═══════════════════════════════════════════════════════════════════════

    function test_addVaccineType_sequentialIds() public {
        vm.startPrank(owner);
        uint16 id0 = registry.addVaccineType("V0", "Vaccine 0", 1, false);
        uint16 id1 = registry.addVaccineType("V1", "Vaccine 1", 2, true);
        uint16 id2 = registry.addVaccineType("V2", "Vaccine 2", 3, false);
        vm.stopPrank();

        assertEq(id0, 0);
        assertEq(id1, 1);
        assertEq(id2, 2);
    }
}
