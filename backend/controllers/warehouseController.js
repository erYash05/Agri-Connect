const asyncHandler = require("../utils/asyncHandler");
const WarehouseReceipt = require("../models/WarehouseReceipt");
const FinancingRequest = require("../models/FinancingRequest");

exports.listReceipts = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === "farmer"
      ? { farmer: req.user._id }
      : req.user.role === "warehousePartner"
        ? { warehousePartner: req.user._id }
        : {};
  res.json(await WarehouseReceipt.find(filter).sort({ createdAt: -1 }).limit(50).populate("farmer warehousePartner", "name email location"));
});

exports.createReceipt = asyncHandler(async (req, res) => {
  const marketValue = Number(req.body.marketValue || 0);
  const payload = {
    farmer: req.body.farmer || req.user._id,
    warehousePartner: req.user.role === "warehousePartner" ? req.user._id : req.body.warehousePartner || req.user._id,
    commodity: req.body.commodity,
    quantityQuintal: Number(req.body.quantityQuintal || 0),
    grade: req.body.grade || "A",
    storageStart: req.body.storageStart || new Date(),
    storageEnd: req.body.storageEnd,
    storageCharges: Number(req.body.storageCharges || 0),
    marketValue,
    financingEligibility: {
      eligible: marketValue >= 50000,
      maxAmount: Math.round(marketValue * 0.7),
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
  if (req.user.role === "farmer" && receipt.farmer.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized to request financing for this receipt");
  }
  const eligibleAmount = receipt.financingEligibility?.maxAmount || Math.round((receipt.marketValue || 0) * 0.7);
  const requestedAmount = Number(req.body.requestedAmount || 0);
  const request = await FinancingRequest.create({
    receipt: receipt._id,
    farmer: req.user.role === "farmer" ? req.user._id : receipt.farmer,
    financePartner: req.user.role === "financePartner" ? req.user._id : undefined,
    requestedAmount,
    eligibleAmount,
    notes: req.body.notes,
    status: requestedAmount > 0 && requestedAmount <= eligibleAmount ? "approved" : "requested",
  });
  await WarehouseReceipt.findByIdAndUpdate(receipt._id, { "financingEligibility.status": request.status });
  res.status(201).json(request);
});

exports.listFinancingRequests = asyncHandler(async (req, res) => {
  const filter = req.user.role === "farmer" ? { farmer: req.user._id } : {};
  res.json(await FinancingRequest.find(filter).sort({ createdAt: -1 }).populate("receipt farmer financePartner", "receiptNo commodity name email"));
});

exports.reviewFinancingRequest = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;
  if (!["approved", "rejected", "disbursed"].includes(status)) {
    res.status(400);
    throw new Error("Invalid financing status");
  }
  const updated = await FinancingRequest.findByIdAndUpdate(
    req.params.requestId,
    { status, financePartner: req.user._id, ...(notes ? { notes } : {}) },
    { new: true }
  );
  if (!updated) {
    res.status(404);
    throw new Error("Financing request not found");
  }
  await WarehouseReceipt.findByIdAndUpdate(updated.receipt, { "financingEligibility.status": status });
  res.json(updated);
});

exports.deferredSellingCalculator = asyncHandler(async (req, res) => {
  const currentPrice = Number(req.body.currentPrice || 0);
  const expectedPrice = Number(req.body.expectedPrice || currentPrice);
  const quantityQuintal = Number(req.body.quantityQuintal || 0);
  const storageCost = Number(req.body.storageCost || 0);
  const premiumGain = (expectedPrice - currentPrice) * quantityQuintal - storageCost;
  res.json({ currentPrice, expectedPrice, quantityQuintal, storageCost, premiumGain, profitable: premiumGain > 0 });
});
