// ==========================================================
// IMPORT LIBRARIES
// ==========================================================

// Chai assertion library
// Used to compare actual results with expected results
const { expect } = require("chai");

// Hardhat ethers library
// Used for deploying contracts and interacting with them
const { ethers } = require("hardhat");


// ==========================================================
// TEST SUITE
// ==========================================================

describe("LandSaleEscrow", function () {

  // Contract instance
  let contract;

  // Test accounts
  let registrar;
  let seller;
  let buyer;

  // ========================================================
  // BEFORE EACH TEST
  // ========================================================

  beforeEach(async function () {

    // Get three blockchain accounts
    // Account[0] = Registrar
    // Account[1] = Seller
    // Account[2] = Buyer
    [registrar, seller, buyer] =
      await ethers.getSigners();

    // Get contract factory
    const LandSaleEscrow =
      await ethers.getContractFactory(
        "LandSaleEscrow"
      );

    // Deploy fresh contract before every test
    contract =
      await LandSaleEscrow.deploy();

    console.log("\n==================================");
    console.log("Contract Deployed");
    console.log("Registrar:", registrar.address);
    console.log("Seller:", seller.address);
    console.log("Buyer:", buyer.address);
    console.log("==================================\n");
  });

  // ========================================================
  // TEST 1
  // Seller Registers Land
  // ========================================================

  it("Seller should register land", async function () {

    await contract.connect(seller)
      .registerLand(
        "Musanze",
        500,
        ethers.parseEther("1")
      );

    const land =
      await contract.getLand(1);

    console.log("Land Registered:");
    console.log("Location:", land.location);
    console.log("Owner:", land.owner);

    expect(
      land.owner
    ).to.equal(
      seller.address
    );
  });

  // ========================================================
  // TEST 2
  // Contract Emits Registration Event
  // ========================================================

  it("Should notify registrar when land is registered", async function () {

    await expect(

      contract.connect(seller)
        .registerLand(
          "Musanze",
          500,
          ethers.parseEther("1")
        )

    )
      .to.emit(
        contract,
        "LandRegistered"
      );
  });

  // ========================================================
  // TEST 3
  // Registrar Approves Land Registration
  // ========================================================

  it("Registrar should approve land registration", async function () {

    await contract.connect(seller)
      .registerLand(
        "Musanze",
        500,
        ethers.parseEther("1")
      );

    await contract
      .approveLandRegistration(1);

    const land =
      await contract.getLand(1);

    console.log(
      "Approved:",
      land.approved
    );

    expect(
      land.approved
    ).to.equal(true);
  });

  // ========================================================
  // TEST 4
  // Seller Lists Approved Land
  // ========================================================

  it("Seller should list approved land for sale", async function () {

    await contract.connect(seller)
      .registerLand(
        "Musanze",
        500,
        ethers.parseEther("1")
      );

    await contract
      .approveLandRegistration(1);

    await contract.connect(seller)
      .listLandForSale(
        1,
        ethers.parseEther("2")
      );

    const land =
      await contract.getLand(1);

    console.log(
      "For Sale:",
      land.forSale
    );

    expect(
      land.forSale
    ).to.equal(true);
  });

  // ========================================================
  // TEST 5
  // Prevent Duplicate Registration
  // ========================================================

  it("Seller cannot register same land twice", async function () {

    await contract.connect(seller)
      .registerLand(
        "Musanze",
        500,
        ethers.parseEther("1")
      );

    await expect(

      contract.connect(seller)
        .registerLand(
          "Musanze",
          500,
          ethers.parseEther("1")
        )

    ).to.be.revertedWith(
      "Land already registered"
    );
  });

  // ========================================================
  // TEST 6
  // Seller Registers Second Land
  // ========================================================

  it("Seller can register second land", async function () {

    await contract.connect(seller)
      .registerLand(
        "Musanze",
        500,
        ethers.parseEther("1")
      );

    await contract.connect(seller)
      .registerLand(
        "Kigali",
        1000,
        ethers.parseEther("2")
      );

    const land2 =
      await contract.getLand(2);

    console.log(
      "Second Land:",
      land2.location
    );

    expect(
      land2.location
    ).to.equal(
      "Kigali"
    );
  });

  // ========================================================
  // TEST 7
  // Buyer Pays For Land
  // ========================================================

  it("Buyer should pay for land", async function () {

    await contract.connect(seller)
      .registerLand(
        "Musanze",
        500,
        ethers.parseEther("1")
      );

    await contract
      .approveLandRegistration(1);

    await contract.connect(seller)
      .listLandForSale(
        1,
        ethers.parseEther("1")
      );

    await contract.connect(buyer)
      .buyLand(
        1,
        {
          value:
          ethers.parseEther("1")
        }
      );

    const sale =
      await contract.getSale(1);

    console.log(
      "Buyer:",
      sale.buyer
    );

    expect(
      sale.buyer
    ).to.equal(
      buyer.address
    );
  });

  // ========================================================
  // TEST 8
  // Registrar Approves Payment
  // ========================================================

  it("Registrar should approve payment", async function () {

    await contract.connect(seller)
      .registerLand(
        "Musanze",
        500,
        ethers.parseEther("1")
      );

    await contract
      .approveLandRegistration(1);

    await contract.connect(seller)
      .listLandForSale(
        1,
        ethers.parseEther("1")
      );

    await contract.connect(buyer)
      .buyLand(
        1,
        {
          value:
          ethers.parseEther("1")
        }
      );

    await contract
      .approvePayment(1);

    const sale =
      await contract.getSale(1);

    console.log(
      "Payment Approved:",
      sale.paymentApproved
    );

    expect(
      sale.paymentApproved
    ).to.equal(true);
  });

  // ========================================================
  // TEST 9
  // Seller Withdraws Payment
  // ========================================================

  it("Seller should withdraw payment", async function () {

    await contract.connect(seller)
      .registerLand(
        "Musanze",
        500,
        ethers.parseEther("1")
      );

    await contract
      .approveLandRegistration(1);

    await contract.connect(seller)
      .listLandForSale(
        1,
        ethers.parseEther("1")
      );

    await contract.connect(buyer)
      .buyLand(
        1,
        {
          value:
          ethers.parseEther("1")
        }
      );

    await contract
      .approvePayment(1);

    await contract.connect(seller)
      .withdrawPayment(1);

    const sale =
      await contract.getSale(1);

    console.log(
      "Seller Paid:",
      sale.sellerPaid
    );

    expect(
      sale.sellerPaid
    ).to.equal(true);
  });

  // ========================================================
  // TEST 10
  // Ownership Transfer
  // ========================================================

  it("Registrar can transfer ownership", async function () {

    await contract.connect(seller)
      .registerLand(
        "Musanze",
        500,
        ethers.parseEther("1")
      );

    await contract
      .approveLandRegistration(1);

    await contract.connect(seller)
      .listLandForSale(
        1,
        ethers.parseEther("1")
      );

    await contract.connect(buyer)
      .buyLand(
        1,
        {
          value:
          ethers.parseEther("1")
        }
      );

    await contract
      .approvePayment(1);

    await contract.connect(seller)
      .withdrawPayment(1);

    await contract
      .transferOwnership(1);

    const land =
      await contract.getLand(1);

    console.log(
      "New Owner:",
      land.owner
    );

    expect(
      land.owner
    ).to.equal(
      buyer.address
    );
  });

});