// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract LandSaleEscrow {

    // =====================================================
    // STATE VARIABLES
    // =====================================================

    // Contract administrator (land registrar)
    address public registrar;

    // Counter for registered lands
    uint256 public landCounter;

    // Counter for completed transactions
    uint256 public transactionCounter;

    // Used to prevent duplicate land registration
    mapping(bytes32 => bool) public registeredLands;

    // =====================================================
    // STRUCTS
    // =====================================================

    struct Land {
        uint256 landId;
        string location;
        uint256 area;
        address owner;
        uint256 price;

        bool registered;
        bool approved;
        bool forSale;
    }

    struct Sale {
        uint256 landId;

        address seller;
        address buyer;

        uint256 amountPaid;

        bool paymentApproved;
        bool sellerPaid;
        bool ownershipTransferred;
    }

    struct TransactionHistory {
        uint256 transactionId;
        uint256 landId;

        address previousOwner;
        address newOwner;

        uint256 salePrice;
        uint256 timestamp;
    }

    // =====================================================
    // STORAGE
    // =====================================================

    mapping(uint256 => Land) public lands;

    mapping(uint256 => Sale) public sales;

    TransactionHistory[] public transactionHistory;

    // =====================================================
    // EVENTS
    // =====================================================

    event LandRegistered(
        uint256 landId,
        address owner,
        string location
    );

    event LandApproved(
        uint256 landId
    );

    event LandListed(
        uint256 landId,
        uint256 price
    );

    event PaymentDeposited(
        uint256 landId,
        address buyer,
        uint256 amount
    );

    event PaymentApproved(
        uint256 landId
    );

    event SellerPaid(
        uint256 landId,
        uint256 amount
    );

    event OwnershipTransferred(
        uint256 landId,
        address oldOwner,
        address newOwner
    );

    // =====================================================
    // CONSTRUCTOR
    // =====================================================

    constructor() {
        registrar = msg.sender;
    }

    // =====================================================
    // MODIFIERS
    // =====================================================

    modifier onlyRegistrar() {
        require(
            msg.sender == registrar,
            "Only registrar allowed"
        );
        _;
    }

    modifier onlyLandOwner(
        uint256 _landId
    ) {
        require(
            lands[_landId].owner ==
            msg.sender,
            "Not land owner"
        );
        _;
    }

    // =====================================================
    // LAND REGISTRATION
    // =====================================================

    function registerLand(
        string memory _location,
        uint256 _area,
        uint256 _price
    )
        public
    {
        bytes32 landKey =
            keccak256(
                abi.encodePacked(
                    _location,
                    _area,
                    msg.sender
                )
            );

        require(
            !registeredLands[landKey],
            "Land already registered"
        );

        landCounter++;

        lands[landCounter] = Land({
            landId: landCounter,
            location: _location,
            area: _area,
            owner: msg.sender,
            price: _price,
            registered: true,
            approved: false,
            forSale: false
        });

        registeredLands[landKey] = true;

        emit LandRegistered(
            landCounter,
            msg.sender,
            _location
        );
    }

    // =====================================================
    // REGISTRAR APPROVES LAND
    // =====================================================

    function approveLandRegistration(
        uint256 _landId
    )
        public
        onlyRegistrar
    {
        require(
            lands[_landId].registered,
            "Land not found"
        );

        lands[_landId].approved = true;

        emit LandApproved(
            _landId
        );
    }

    // =====================================================
    // OWNER LISTS LAND FOR SALE
    // =====================================================

    function listLandForSale(
        uint256 _landId,
        uint256 _price
    )
        public
        onlyLandOwner(_landId)
    {
        require(
            lands[_landId].approved,
            "Land not approved"
        );

        lands[_landId].forSale = true;

        lands[_landId].price =
            _price;

        emit LandListed(
            _landId,
            _price
        );
    }

    // =====================================================
    // BUYER DEPOSITS PAYMENT
    // =====================================================

    function buyLand(
        uint256 _landId
    )
        public
        payable
    {
        Land storage land =
            lands[_landId];

        require(
            land.forSale,
            "Land not for sale"
        );

        require(
            msg.value ==
            land.price,
            "Incorrect payment"
        );

        sales[_landId] = Sale({
            landId: _landId,
            seller: land.owner,
            buyer: msg.sender,
            amountPaid: msg.value,
            paymentApproved: false,
            sellerPaid: false,
            ownershipTransferred: false
        });

        emit PaymentDeposited(
            _landId,
            msg.sender,
            msg.value
        );
    }

    // =====================================================
    // REGISTRAR APPROVES PAYMENT
    // =====================================================

    function approvePayment(
        uint256 _landId
    )
        public
        onlyRegistrar
    {
        Sale storage sale =
            sales[_landId];

        require(
            sale.buyer != address(0),
            "No buyer"
        );

        sale.paymentApproved =
            true;

        emit PaymentApproved(
            _landId
        );
    }

    // =====================================================
    // SELLER WITHDRAWS PAYMENT
    // =====================================================

    function withdrawPayment(
        uint256 _landId
    )
        public
    {
        Sale storage sale =
            sales[_landId];

        require(
            msg.sender ==
            sale.seller,
            "Not seller"
        );

        require(
            sale.paymentApproved,
            "Payment not approved"
        );

        require(
            !sale.sellerPaid,
            "Already paid"
        );

        sale.sellerPaid = true;

        payable(
            sale.seller
        ).transfer(
            sale.amountPaid
        );

        emit SellerPaid(
            _landId,
            sale.amountPaid
        );
    }

    // =====================================================
    // REGISTRAR TRANSFERS OWNERSHIP
    // =====================================================

    function transferOwnership(
        uint256 _landId
    )
        public
        onlyRegistrar
    {
        Sale storage sale =
            sales[_landId];

        Land storage land =
            lands[_landId];

        require(
            sale.paymentApproved,
            "Payment not approved"
        );

        require(
            sale.sellerPaid,
            "Seller not paid"
        );

        require(
            !sale.ownershipTransferred,
            "Already transferred"
        );

        address oldOwner =
            land.owner;

        land.owner =
            sale.buyer;

        land.forSale =
            false;

        sale.ownershipTransferred =
            true;

        transactionCounter++;

        transactionHistory.push(
            TransactionHistory({
                transactionId:
                    transactionCounter,
                landId:
                    _landId,
                previousOwner:
                    oldOwner,
                newOwner:
                    sale.buyer,
                salePrice:
                    sale.amountPaid,
                timestamp:
                    block.timestamp
            })
        );

        emit OwnershipTransferred(
            _landId,
            oldOwner,
            sale.buyer
        );
    }

    // =====================================================
    // VIEW FUNCTIONS
    // =====================================================

    function getLand(
        uint256 _landId
    )
        public
        view
        returns (
            Land memory
        )
    {
        return lands[_landId];
    }

    function getSale(
        uint256 _landId
    )
        public
        view
        returns (
            Sale memory
        )
    {
        return sales[_landId];
    }

    function getTransactionCount()
        public
        view
        returns (
            uint256
        )
    {
        return transactionHistory.length;
    }

    function getContractBalance()
        public
        view
        returns (
            uint256
        )
    {
        return address(this).balance;
    }
}