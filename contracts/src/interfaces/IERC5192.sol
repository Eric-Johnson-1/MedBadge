// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title IERC5192 — Minimal Soulbound NFTs
/// @notice Interface for ERC-5192, defining the locked state for Soulbound Tokens.
///         Tokens implementing this interface are permanently bound to the receiving address.
/// @dev See https://eips.ethereum.org/EIPS/eip-5192
interface IERC5192 {
    /// @notice Emitted when the locking status of a token is changed to locked.
    /// @dev If a token is minted and the status is locked, this event should be emitted.
    /// @param tokenId The identifier for a token.
    event Locked(uint256 tokenId);

    /// @notice Emitted when the locking status of a token is changed to unlocked.
    /// @dev If a token is minted and the status is unlocked, this event should be emitted.
    /// @param tokenId The identifier for a token.
    event Unlocked(uint256 tokenId);

    /// @notice Returns the locking status of an SBT.
    /// @dev SBTs assigned to zero address are considered invalid, and queries
    ///      about them SHOULD throw.
    /// @param tokenId The identifier for an SBT.
    /// @return Whether the SBT is locked.
    function locked(uint256 tokenId) external view returns (bool);
}
