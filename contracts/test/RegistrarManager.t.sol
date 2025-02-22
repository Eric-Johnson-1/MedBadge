// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "../src/RegistrarManager.sol";

/// @title RegistrarManagerTest — Unit tests for institution and registrar management
contract RegistrarManagerTest is Test {
    RegistrarManager public manager;
    address public owner = address(0x1);
    address public instAdmin = address(0x2);
    address public registrar1 = address(0x3);
    address public registrar2 = address(0x4);
    address public nobody = address(0x5);

    function setUp() public {
        vm.prank(owner);
        manager = new RegistrarManager(owner);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                    registerInstitution
    // ═══════════════════════════════════════════════════════════════════════

    function test_registerInstitution_success() public {
        vm.prank(owner);
        uint16 id = manager.registerInstitution("Hospital A", instAdmin);

        assertEq(id, 1); // IDs start at 1
        (string memory name, address admin, bool active, uint32 count) = manager
            .getInstitution(id);
        assertEq(name, "Hospital A");
        assertEq(admin, instAdmin);
        assertTrue(active);
        assertEq(count, 0);
    }

    function test_registerInstitution_emitsEvent() public {
        vm.prank(owner);
        vm.expectEmit(true, true, false, true);
        emit RegistrarManager.InstitutionRegistered(1, "Hospital A", instAdmin);
        manager.registerInstitution("Hospital A", instAdmin);
    }

    function test_registerInstitution_revert_notOwner() public {
        vm.prank(nobody);
        vm.expectRevert(
            abi.encodeWithSignature(
                "OwnableUnauthorizedAccount(address)",
                nobody
            )
        );
        manager.registerInstitution("Hospital", instAdmin);
    }

    function test_registerInstitution_revert_emptyName() public {
        vm.prank(owner);
        vm.expectRevert(RegistrarManager.InstitutionNameEmpty.selector);
        manager.registerInstitution("", instAdmin);
    }

    function test_registerInstitution_revert_zeroAddress() public {
        vm.prank(owner);
        vm.expectRevert(RegistrarManager.InvalidAddress.selector);
        manager.registerInstitution("Hospital", address(0));
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                    Institution lifecycle
    // ═══════════════════════════════════════════════════════════════════════

    function test_deactivateInstitution() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital", instAdmin);
        manager.deactivateInstitution(id);
        vm.stopPrank();

        (, , bool active, ) = manager.getInstitution(id);
        assertFalse(active);
    }

    function test_reactivateInstitution() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital", instAdmin);
        manager.deactivateInstitution(id);
        manager.reactivateInstitution(id);
        vm.stopPrank();

        (, , bool active, ) = manager.getInstitution(id);
        assertTrue(active);
    }

    function test_updateInstitutionAdmin() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital", instAdmin);
        address newAdmin = address(0x99);
        manager.updateInstitutionAdmin(id, newAdmin);
        vm.stopPrank();

        (, address admin, , ) = manager.getInstitution(id);
        assertEq(admin, newAdmin);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                         Registrars
    // ═══════════════════════════════════════════════════════════════════════

    function test_ownerAddRegistrar() public {
        vm.startPrank(owner);
        uint16 instId = manager.registerInstitution("Hospital", instAdmin);
        manager.ownerAddRegistrar(registrar1, instId);
        vm.stopPrank();

        assertTrue(manager.isRegistrar(registrar1));
        assertEq(manager.getRegistrarInstitution(registrar1), instId);
    }

    function test_institutionAdminAddRegistrar() public {
        vm.prank(owner);
        uint16 instId = manager.registerInstitution("Hospital", instAdmin);

        vm.prank(instAdmin);
        manager.addRegistrar(registrar1, instId);

        assertTrue(manager.isRegistrar(registrar1));
    }

    function test_institutionAdminRemoveRegistrar() public {
        vm.prank(owner);
        uint16 instId = manager.registerInstitution("Hospital", instAdmin);

        vm.prank(instAdmin);
        manager.addRegistrar(registrar1, instId);

        vm.prank(instAdmin);
        manager.removeRegistrar(registrar1, instId);

        assertFalse(manager.isRegistrar(registrar1));
    }

    function test_addRegistrar_revert_nonAdmin() public {
        vm.prank(owner);
        uint16 instId = manager.registerInstitution("Hospital", instAdmin);

        vm.prank(nobody);
        vm.expectRevert(RegistrarManager.NotInstitutionAdmin.selector);
        manager.addRegistrar(registrar1, instId);
    }

    function test_addRegistrar_revert_inactiveInstitution() public {
        vm.startPrank(owner);
        uint16 instId = manager.registerInstitution("Hospital", instAdmin);
        manager.deactivateInstitution(instId);
        vm.stopPrank();

        vm.prank(instAdmin);
        vm.expectRevert(RegistrarManager.InstitutionNotActive.selector);
        manager.addRegistrar(registrar1, instId);
    }

    function test_addRegistrar_revert_alreadyActive() public {
        vm.prank(owner);
        uint16 instId = manager.registerInstitution("Hospital", instAdmin);

        vm.startPrank(instAdmin);
        manager.addRegistrar(registrar1, instId);

        vm.expectRevert(RegistrarManager.RegistrarAlreadyActive.selector);
        manager.addRegistrar(registrar1, instId);
        vm.stopPrank();
    }

    function test_removeRegistrar_revert_wrongInstitution() public {
        vm.startPrank(owner);
        uint16 instId1 = manager.registerInstitution("Hospital A", instAdmin);
        uint16 instId2 = manager.registerInstitution(
            "Hospital B",
            address(0x88)
        );
        vm.stopPrank();

        vm.prank(instAdmin);
        manager.addRegistrar(registrar1, instId1);

        // Try removing registrar1 from instId2 (wrong institution)
        vm.prank(address(0x88));
        vm.expectRevert(RegistrarManager.RegistrarNotInInstitution.selector);
        manager.removeRegistrar(registrar1, instId2);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                      Institution deactivation effects
    // ═══════════════════════════════════════════════════════════════════════

    function test_isRegistrar_returnsFalse_whenInstitutionDeactivated() public {
        vm.startPrank(owner);
        uint16 instId = manager.registerInstitution("Hospital", instAdmin);
        manager.ownerAddRegistrar(registrar1, instId);

        assertTrue(manager.isRegistrar(registrar1));

        manager.deactivateInstitution(instId);
        vm.stopPrank();

        // Registrar is still "active" internally, but institution is deactivated → isRegistrar returns false
        assertFalse(manager.isRegistrar(registrar1));
    }

    function test_registrarCount_updates() public {
        vm.prank(owner);
        uint16 instId = manager.registerInstitution("Hospital", instAdmin);

        vm.startPrank(instAdmin);
        manager.addRegistrar(registrar1, instId);
        manager.addRegistrar(registrar2, instId);
        vm.stopPrank();

        (, , , uint32 count) = manager.getInstitution(instId);
        assertEq(count, 2);

        vm.prank(instAdmin);
        manager.removeRegistrar(registrar1, instId);

        (, , , count) = manager.getInstitution(instId);
        assertEq(count, 1);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                          Pause
    // ═══════════════════════════════════════════════════════════════════════

    function test_pause_unpause() public {
        vm.startPrank(owner);
        manager.pause();
        assertTrue(manager.paused());

        manager.unpause();
        assertFalse(manager.paused());
        vm.stopPrank();
    }

    function test_pause_revert_nonOwner() public {
        vm.prank(nobody);
        vm.expectRevert(
            abi.encodeWithSignature(
                "OwnableUnauthorizedAccount(address)",
                nobody
            )
        );
        manager.pause();
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Owner Remove Registrar
    // ═══════════════════════════════════════════════════════════════════════

    function test_ownerRemoveRegistrar() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital RM", instAdmin);
        manager.ownerAddRegistrar(registrar1, id);

        // Owner can directly remove a registrar
        manager.ownerRemoveRegistrar(registrar1, id);
        vm.stopPrank();

        assertFalse(manager.isRegistrar(registrar1));
    }

    function test_ownerRemoveRegistrar_nonOwner_reverts() public {
        vm.prank(nobody);
        vm.expectRevert(
            abi.encodeWithSignature(
                "OwnableUnauthorizedAccount(address)",
                nobody
            )
        );
        manager.ownerRemoveRegistrar(registrar1, 1);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Event Verification
    // ═══════════════════════════════════════════════════════════════════════

    function test_deactivateInstitution_emitsEvent() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital DE", instAdmin);

        vm.expectEmit(true, false, false, false);
        emit RegistrarManager.InstitutionDeactivated(id);
        manager.deactivateInstitution(id);
        vm.stopPrank();
    }

    function test_reactivateInstitution_emitsEvent() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital RE", instAdmin);
        manager.deactivateInstitution(id);

        vm.expectEmit(true, false, false, false);
        emit RegistrarManager.InstitutionReactivated(id);
        manager.reactivateInstitution(id);
        vm.stopPrank();
    }

    function test_updateInstitutionAdmin_emitsEvent() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital UA", instAdmin);
        address newAdmin = address(0x42);

        vm.expectEmit(true, true, true, false);
        emit RegistrarManager.InstitutionAdminUpdated(id, instAdmin, newAdmin);
        manager.updateInstitutionAdmin(id, newAdmin);
        vm.stopPrank();
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Access Control
    // ═══════════════════════════════════════════════════════════════════════

    function test_updateInstitutionAdmin_nonOwner_reverts() public {
        vm.prank(owner);
        uint16 id = manager.registerInstitution("Hospital AC", instAdmin);

        vm.prank(nobody);
        vm.expectRevert(
            abi.encodeWithSignature(
                "OwnableUnauthorizedAccount(address)",
                nobody
            )
        );
        manager.updateInstitutionAdmin(id, address(0x99));
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Ownable2Step
    // ═══════════════════════════════════════════════════════════════════════

    function test_ownable2Step_twoStepTransfer() public {
        address newOwner = address(0x42);

        vm.prank(owner);
        manager.transferOwnership(newOwner);

        // Owner hasn't changed yet
        assertEq(manager.owner(), owner);

        vm.prank(newOwner);
        manager.acceptOwnership();

        assertEq(manager.owner(), newOwner);
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: Duplicate State Changes
    // ═══════════════════════════════════════════════════════════════════════

    function test_deactivateInstitution_alreadyInactive_reverts() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital DI", instAdmin);
        manager.deactivateInstitution(id);

        vm.expectRevert(RegistrarManager.InstitutionAlreadyInactive.selector);
        manager.deactivateInstitution(id);
        vm.stopPrank();
    }

    function test_reactivateInstitution_alreadyActive_reverts() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital RA", instAdmin);

        vm.expectRevert(RegistrarManager.InstitutionAlreadyActive.selector);
        manager.reactivateInstitution(id);
        vm.stopPrank();
    }

    // ═══════════════════════════════════════════════════════════════════════
    //                   Edge Cases: View Functions
    // ═══════════════════════════════════════════════════════════════════════

    function test_getRegistrarInstitution_unknownAddress() public view {
        // Unknown address should return institutionId 0 (default)
        uint16 id = manager.getRegistrarInstitution(address(0xDEAD));
        assertEq(id, 0);
    }

    function test_registrarCount_afterRemoval() public {
        vm.startPrank(owner);
        uint16 id = manager.registerInstitution("Hospital Count", instAdmin);
        manager.ownerAddRegistrar(registrar1, id);
        manager.ownerAddRegistrar(registrar2, id);
        vm.stopPrank();

        // Both should be active
        assertTrue(manager.isRegistrar(registrar1));
        assertTrue(manager.isRegistrar(registrar2));

        // Admin removes registrar2
        vm.prank(instAdmin);
        manager.removeRegistrar(registrar2, id);

        assertFalse(manager.isRegistrar(registrar2));
        assertTrue(manager.isRegistrar(registrar1)); // unaffected
    }
}
