const asyncHandler = require("../utils/asyncHandler");
const WarehouseReceipt = require("../models/WarehouseReceipt");
const FinancingRequest = require("../models/FinancingRequest");

exports.listReceipts = asyncHandler(async (req, res) => {
  res.json(await WarehouseReceipt.find({}).sort({ createdAt: -1 }).limit(50).populate("farmer warehousePartner"));
});

exports.createReceipt = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    financingEligibility: {
      eligible: req.body.marketValue >= 50000,
      maxAmount: Math.round((req.body.marketValue || 0) * 0.7),
      lender: "Agri Finance Partner",
      status: "eligible",
    },
  };
  res.status(201).json(await WarehouseReceipt.create(payload));
});

exports.createFinancingRequest = asyncHandler(async (req, res) => {
  const receipt = await WarehouseReceipt.findById(req.body.receipt);
  if (!receipt) {
    res.status(404);
    throw new Error("Warehouse receipt not found");
  }
  const eligibleAmount = receipt.financingEligibility?.maxAmount || Math.round((receipt.marketValue || 0) * 0.7);
  const request = await FinancingRequest.create({
    ...req.body,
    farmer: req.user.role === "farmer" ? req.user._id : req.body.farmer || receipt.farmer,
    eligibleAmount,
    status: req.body.requestedAmount <= eligibleAmount ? "approved" : "requested",
  });
  await WarehouseReceipt.findByIdAndUpdate(receipt._id, { "financingEligibility.status": request.status });
  res.status(201).json(request);
});

exports.listFinancingRequests = asyncHandler(async (req, res) => {
  const filter = req.user.role === "farmer" ? { farmer: req.user._id } : {};
  res.json(await FinancingRequest.find(filter).sort({ createdAt: -1 }).populate("receipt farmer financePartner"));
});

exports.deferredSellingCalculator = asyncHandler(async (req, res) => {
  const currentPrice = Number(req.body.currentPrice || 0);
  const expectedPrice = Number(req.body.expectedPrice || currentPrice);
  const quantityQuintal = Number(req.body.quantityQuintal || 0);
  const storageCost = Number(req.body.storageCost || 0);
  const premiumGain = (expectedPrice - currentPrice) * quantityQuintal - storageCost;
  res.json({ currentPrice, expectedPrice, quantityQuintal, storageCost, premiumGain, profitable: premiumGain > 0 });
});
