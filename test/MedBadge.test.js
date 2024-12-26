const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MedBadge", function () {
  let contract;
  let owner;
  let addr1;
  let addr2;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("MedBadge");
    contract = await Factory.deploy();
    await contract.waitForDeployment();
  });

}
