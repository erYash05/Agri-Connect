const connectDB = require("../config/db");
const User = require("../models/User");
const CropListing = require("../models/CropListing");
const WarehouseReceipt = require("../models/WarehouseReceipt");
const ServiceProviderProfile = require("../models/ServiceProviderProfile");
const BuyerProfile = require("../models/BuyerProfile");
const FarmerProfile = require("../models/FarmerProfile");
const Bid = require("../models/Bid");
const ConnectionRequest = require("../models/ConnectionRequest");
const Notification = require("../models/Notification");
const Review = require("../models/Review");
const Dispute = require("../models/Dispute");
const Order = require("../models/Order");
const Escrow = require("../models/Escrow");
const LogisticsRequest = require("../models/LogisticsRequest");
const FinancingRequest = require("../models/FinancingRequest");
const marketPriceService = require("../services/marketPriceService");

async function seed() {
  await connectDB();
  await Promise.all([
    User.deleteMany({}),
    CropListing.deleteMany({}),
    WarehouseReceipt.deleteMany({}),
    ServiceProviderProfile.deleteMany({}),
    BuyerProfile.deleteMany({}),
    FarmerProfile.deleteMany({}),
    Bid.deleteMany({}),
    ConnectionRequest.deleteMany({}),
    Notification.deleteMany({}),
    Review.deleteMany({}),
    Dispute.deleteMany({}),
    Order.deleteMany({}),
    Escrow.deleteMany({}),
    LogisticsRequest.deleteMany({}),
    FinancingRequest.deleteMany({}),
  ]);

  const [farmer, buyer, provider, _admin, warehouse, finance] = await User.create([
    { role: "farmer", name: "Ramesh Patel", email: "farmer@agriconnect.test", phone: "9999990001", password: "Password123", location: { village: "Sanwer", district: "Indore" }, kyc: { status: "verified" }, trustScore: 92 },
    { role: "buyer", name: "Narmada Foods", email: "buyer@agriconnect.test", phone: "9999990002", password: "Password123", location: { district: "Bhopal" }, trustScore: 88 },
    { role: "serviceProvider", name: "MP Rural Logistics", email: "provider@agriconnect.test", phone: "9999990003", password: "Password123", location: { district: "Indore" }, kyc: { status: "verified" }, trustScore: 91 },
    { role: "admin", name: "Admin", email: "admin@agriconnect.test", phone: "9999990004", password: "Password123", location: { district: "Indore" }, trustScore: 100 },
    { role: "warehousePartner", name: "Indore Warehouse", email: "warehouse@agriconnect.test", phone: "9999990005", password: "Password123", location: { district: "Indore" }, trustScore: 95 },
    { role: "financePartner", name: "Agri Finance Partner", email: "finance@agriconnect.test", phone: "9999990006", password: "Password123", location: { district: "Indore" }, trustScore: 93 },
  ]);

  await Promise.all([
    FarmerProfile.create({ user: farmer._id, farmSizeAcres: 11.5, primaryCrops: ["Soybean", "Wheat"], irrigationType: "tube well", bankVerified: true, preferredMandis: ["Indore", "Ujjain"] }),
    BuyerProfile.create({ user: buyer._id, businessName: "Narmada Foods Pvt Ltd", gstin: "23ABCDE1234F1Z5", procurementCrops: ["Soybean", "Wheat"], monthlyCapacityQuintals: 8000, escrowLimit: 5000000 }),
    ServiceProviderProfile.create({ user: provider._id, services: ["logistics", "quality_verification", "collection"], serviceFeePercent: 2, verificationStatus: "verified", operatingDistricts: ["Indore", "Dewas", "Ujjain"], completedJobs: 48 }),
  ]);

  const [soybeanListing] = await CropListing.create([
    { farmer: farmer._id, commodity: "Soybean", variety: "JS-9560", quantityQuintal: 72, grade: "A", moisturePercent: 9.8, expectedPrice: 4725, location: { village: "Sanwer", district: "Indore" }, harvestWindow: { from: new Date(), to: new Date(Date.now() + 7 * 86400000) } },
    { farmer: farmer._id, commodity: "Wheat", variety: "Sharbati", quantityQuintal: 110, grade: "Premium", moisturePercent: 10.5, expectedPrice: 2575, location: { village: "Ashta", district: "Sehore" } },
  ]);

  const bid = await Bid.create({
    cropListing: soybeanListing._id,
    buyer: buyer._id,
    farmer: farmer._id,
    pricePerQuintal: 4760,
    quantityQuintal: 72,
    message: "Escrow ready, pickup included.",
    status: "accepted",
  });

  const order = await Order.create({
    cropListing: soybeanListing._id,
    bid: bid._id,
    farmer: farmer._id,
    buyer: buyer._id,
    serviceProvider: provider._id,
    quantityQuintal: 72,
    pricePerQuintal: 4760,
    totalAmount: 342720,
    status: "escrow_funded",
    delivery: { pickupAddress: "Sanwer, Indore", dropAddress: "Bhopal processing unit" },
  });

  await Escrow.create({
    order: order._id,
    buyer: buyer._id,
    farmer: farmer._id,
    amount: 342720,
    status: "funded",
    invoiceNo: `INV-${order.orderNo}`,
    transactions: [{ type: "deposit", amount: 342720, status: "success", reference: "SIM-DEMO" }],
  });

  await LogisticsRequest.create({
    order: order._id,
    provider: provider._id,
    serviceType: "logistics",
    fee: 6800,
    status: "assigned",
    route: { from: "Sanwer", to: "Bhopal", distanceKm: 207, optimizedPath: ["Sanwer", "Dewas", "Bhopal"] },
  });

  const receipt = await WarehouseReceipt.create({
    farmer: farmer._id,
    warehousePartner: warehouse._id,
    commodity: "Soybean",
    quantityQuintal: 72,
    grade: "A",
    storageStart: new Date(),
    marketValue: 340200,
    financingEligibility: { eligible: true, maxAmount: 238140, lender: "Agri Finance Partner", status: "eligible" },
  });

  await FinancingRequest.create({
    receipt: receipt._id,
    farmer: farmer._id,
    financePartner: finance._id,
    requestedAmount: 200000,
    eligibleAmount: 238140,
    status: "approved",
  });

  await ConnectionRequest.create({
    cropListing: soybeanListing._id,
    buyer: buyer._id,
    farmer: farmer._id,
    message: "Can we discuss bulk pickup?",
    status: "accepted",
    roomId: `crop:${soybeanListing._id}:buyer:${buyer._id}`,
  });

  await Notification.create({ user: farmer._id, type: "offer", title: "Demo offer accepted", body: "Narmada Foods has funded escrow.", data: { order: order._id } });
  await Review.create({ reviewer: farmer._id, target: provider._id, order: order._id, rating: 5, comment: "Fast pickup and good communication." });

  await marketPriceService.syncLivePrices();
  console.log("Seed complete. Demo logins: farmer@agriconnect.test / Password123, buyer@agriconnect.test / Password123");
  process.exit(0);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
