const asyncHandler = require("../utils/asyncHandler");
const marketplaceService = require("../services/marketplaceService");
const { AcceptBidCommand, ReleaseEscrowCommand, AssignLogisticsCommand } = require("../commands");

exports.listCrops = asyncHandler(async (req, res) => {
  res.json(await marketplaceService.listCrops(req.query));
});

exports.getCrop = asyncHandler(async (req, res) => {
  const crop = await marketplaceService.getCrop(req.params.cropId);
  if (!crop) {
    res.status(404);
    throw new Error("Crop listing not found");
  }
  res.json(crop);
});

exports.createCrop = asyncHandler(async (req, res) => {
  res.status(201).json(await marketplaceService.createCrop(req.user._id, req.body));
});

exports.listBids = asyncHandler(async (req, res) => {
  res.json(await marketplaceService.listBids(req.user, req.query));
});

exports.createBid = asyncHandler(async (req, res) => {
  res.status(201).json(await marketplaceService.createBid(req.user._id, req.body));
});

exports.listConnections = asyncHandler(async (req, res) => {
  res.json(await marketplaceService.listConnections(req.user));
});

exports.sendConnectionRequest = asyncHandler(async (req, res) => {
  res.status(201).json(await marketplaceService.sendConnectionRequest(req.user._id, req.body));
});

exports.respondConnectionRequest = asyncHandler(async (req, res) => {
  res.json(await marketplaceService.respondConnectionRequest(req.params.requestId, req.body.status, req.user));
});

exports.acceptBid = asyncHandler(async (req, res) => {
  const order = await new AcceptBidCommand({ bidId: req.params.bidId, user: req.user }).execute();
  res.status(201).json(order);
});

exports.fundEscrow = asyncHandler(async (req, res) => {
  res.status(201).json(await marketplaceService.fundEscrow(req.params.orderId, req.user));
});

exports.releaseEscrow = asyncHandler(async (req, res) => {
  res.json(await new ReleaseEscrowCommand({ orderId: req.params.orderId, user: req.user }).execute());
});

exports.refundEscrow = asyncHandler(async (req, res) => {
  res.json(await marketplaceService.refundEscrow(req.params.orderId, req.body.reason));
});

exports.assignLogistics = asyncHandler(async (req, res) => {
  res.status(201).json(await new AssignLogisticsCommand({ orderId: req.params.orderId, payload: req.body, user: req.user }).execute());
});
