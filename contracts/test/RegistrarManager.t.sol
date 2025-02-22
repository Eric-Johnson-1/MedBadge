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

}
}
