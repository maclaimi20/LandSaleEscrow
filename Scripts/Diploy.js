const { ethers } = require("hardhat");
async function main() {

    const LandSaleEscrow =
        await ethers.getContractFactory("LandSaleEscrow");

    const landSaleEscrow =
        await LandSaleEscrow.deploy();

    await landSaleEscrow.waitForDeployment();

    console.log(
        "Contract deployed to:",
        await landSaleEscrow.getAddress()
    );
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});