const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("LandSaleEscrow Contract", function () {

    let landSaleEscrow;
    let registrar;
    let seller;
    let buyer;

    beforeEach(async function () {

        [registrar, seller, buyer] = await ethers.getSigners();

        const LandSaleEscrow = await ethers.getContractFactory("LandSaleEscrow");

        landSaleEscrow = await LandSaleEscrow.deploy();

        await landSaleEscrow.waitForDeployment();
    });

    it("Should set deployer as registrar", async function () {

        expect(await landSaleEscrow.registrar())
            .to.equal(registrar.address);

    });

    it("Should initialize landCounter to zero", async function () {

        expect(await landSaleEscrow.landCounter())
            .to.equal(0);

    });

    it("Should initialize transactionCounter to zero", async function () {

        expect(await landSaleEscrow.transactionCounter())
            .to.equal(0);

    });

});