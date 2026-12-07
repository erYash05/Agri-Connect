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
  const bid = await marketplaceService.createBid(req.user._id, req.body);
  const io = req.app.get("io");
  if (io && bid) {
    const farmerId = String(bid.farmer?._id || bid.farmer);
    const cropId = String(bid.cropListing?._id || bid.cropListing);
    const roomId = `crop:${cropId}:buyer:${String(req.user._id)}`;
    const payload = {
      _id: bid._id,
      buyerId: String(req.user._id),
      farmerId,
      cropListingId: cropId,
      pricePerQuintal: bid.pricePerQuintal,
      quantityQuintal: bid.quantityQuintal,
      message: bid.message || `New bid Rs ${bid.pricePerQuintal}/q`,
      roomId,
      at: new Date(),
    };
    io.to(`user:${farmerId}`).emit("farmer:newBid", payload);
    io.to(`user:${farmerId}`).emit("notification:new", {
      type: "offer",
      title: "New buyer bid received",
      body: `Rs ${bid.pricePerQuintal}/q for ${bid.quantityQuintal} quintals`,
      data: { roomId, cropListing: cropId, bidId: bid._id },
      createdAt: new Date(),
    });
    io.to(roomId).emit("bid:update", { ...payload, by: String(req.user._id) });
  }
  res.status(201).json(bid);
});

exports.counterBid = asyncHandler(async (req, res) => {
  const bid = await marketplaceService.counterBid(req.params.bidId, req.body, req.user);
  const io = req.app.get("io");
  if (io && bid) {
    const farmerId = String(bid.farmer?._id || bid.farmer);
    const buyerId = String(bid.buyer?._id || bid.buyer);
    const cropId = String(bid.cropListing?._id || bid.cropListing);
    const roomId = `crop:${cropId}:buyer:${buyerId}`;
    const targetUserId = String(req.user._id) === farmerId ? buyerId : farmerId;
    const payload = {
      _id: bid._id,
      buyerId,
      farmerId,
      cropListingId: cropId,
      pricePerQuintal: bid.pricePerQuintal,
      quantityQuintal: bid.quantityQuintal,
      message: bid.message,
      roomId,
      by: String(req.user._id),
      at: new Date(),
    };
    if (String(req.user._id) === farmerId) {
      io.to(`user:${buyerId}`).emit("buyer:counterOffer", payload);
    } else {
      io.to(`user:${farmerId}`).emit("farmer:newBid", payload);
    }
    io.to(`user:${targetUserId}`).emit("notification:new", {
      type: "offer",
      title: "Counter offer received",
      body: `Updated price: Rs ${bid.pricePerQuintal}/q`,
      data: { roomId, cropListing: cropId, bidId: bid._id },
      createdAt: new Date(),
    });
    io.to(roomId).emit("bid:update", payload);
  }
  res.json(bid);
});

exports.listConnections = asyncHandler(async (req, res) => {
  res.json(await marketplaceService.listConnections(req.user));
});

exports.sendConnectionRequest = asyncHandler(async (req, res) => {
  const request = await marketplaceService.sendConnectionRequest(req.user._id, req.body);
  const io = req.app.get("io");
  if (io && request) {
    const payload = {
      _id: request._id,
      buyerId: String(request.buyer),
      farmerId: String(request.farmer),
      cropListingId: String(request.cropListing),
      roomId: request.roomId,
      message: request.message,
      at: new Date(),
    };
    io.to(`user:${request.farmer}`).emit("farmer:connectionRequest", payload);
    io.to(`user:${request.farmer}`).emit("notification:new", {
      type: "connection",
      title: "New buyer connection request",
      body: request.message || "A buyer wants to negotiate your crop.",
      data: { roomId: request.roomId, cropListing: request.cropListing },
      createdAt: new Date(),
    });
  }
  res.status(201).json(request);
});

exports.respondConnectionRequest = asyncHandler(async (req, res) => {
  const request = await marketplaceService.respondConnectionRequest(req.params.requestId, req.body.status, req.user);
  const io = req.app.get("io");
  if (io && request) {
    const payload = {
      _id: request._id,
      farmerId: String(request.farmer),
      buyerId: String(request.buyer),
      cropListingId: String(request.cropListing),
      roomId: request.roomId,
      accepted: request.status === "accepted",
      message: `Connection ${request.status}`,
      at: new Date(),
    };
    io.to(`user:${request.buyer}`).emit("buyer:connectionResponse", payload);
    io.to(`user:${request.buyer}`).emit("notification:new", {
      type: "connection",
      title: `Connection ${request.status}`,
      body: request.status === "accepted" ? "Farmer accepted your request. Ready to negotiate!" : "Farmer declined your request.",
      data: { roomId: request.roomId, cropListing: request.cropListing },
      createdAt: new Date(),
    });
  }
  res.json(request);
});

exports.acceptBid = asyncHandler(async (req, res) => {
  const order = await new AcceptBidCommand({ bidId: req.params.bidId, user: req.user }).execute();
  const io = req.app.get("io");
  if (io && order) {
    const roomId = `crop:${String(order.cropListing)}:buyer:${String(order.buyer)}`;
    io.to(`user:${order.buyer}`).emit("order:created", order);
    io.to(`user:${order.farmer}`).emit("order:created", order);
    io.to(`user:${order.buyer}`).emit("notification:new", {
      type: "offer",
      title: "Bid accepted — Order created",
      body: `Order ${order.orderNo} created. Fund escrow to proceed.`,
      data: { order: order._id },
      createdAt: new Date(),
    });
    io.to(roomId).emit("bid:update", { status: "accepted", orderId: order._id, orderNo: order.orderNo, pricePerQuintal: order.pricePerQuintal, at: new Date() });
  }
  res.status(201).json(order);
});

exports.fundEscrow = asyncHandler(async (req, res) => {
  const result = await marketplaceService.fundEscrow(req.params.orderId, req.user);
  const io = req.app.get("io");
  if (io && result?.order) {
    const { order } = result;
    io.to(`user:${order.farmer}`).emit("order:updated", order);
    io.to(`user:${order.buyer}`).emit("order:updated", order);
    io.to(`user:${order.farmer}`).emit("notification:new", {
      type: "escrow",
      title: "Escrow funded",
      body: `Buyer funded escrow for order ${order.orderNo}.`,
      data: { order: order._id },
      createdAt: new Date(),
    });
  }
  res.status(201).json(result.escrow || result);
});

exports.releaseEscrow = asyncHandler(async (req, res) => {
  const result = await new ReleaseEscrowCommand({ orderId: req.params.orderId, user: req.user }).execute();
  const io = req.app.get("io");
  if (io && result?.order) {
    const { order } = result;
    io.to(`user:${order.farmer}`).emit("order:updated", order);
    io.to(`user:${order.buyer}`).emit("order:updated", order);
    if (order.serviceProvider) io.to(`user:${order.serviceProvider}`).emit("order:updated", order);
    io.to(`user:${order.farmer}`).emit("notification:new", {
      type: "escrow",
      title: "Escrow released & Order completed",
      body: `Order ${order.orderNo} completed. Payment released!`,
      data: { order: order._id },
      createdAt: new Date(),
    });
  }
  res.json(result.escrow || result);
});

exports.refundEscrow = asyncHandler(async (req, res) => {
  const escrow = await marketplaceService.refundEscrow(req.params.orderId, req.body.reason);
  const io = req.app.get("io");
  if (io && escrow) {
    io.to(`user:${escrow.farmer}`).emit("order:updated", { _id: escrow.order, status: "cancelled" });
    io.to(`user:${escrow.buyer}`).emit("order:updated", { _id: escrow.order, status: "cancelled" });
  }
  res.json(escrow);
});

exports.assignLogistics = asyncHandler(async (req, res) => {
  const result = await new AssignLogisticsCommand({ orderId: req.params.orderId, payload: req.body, user: req.user }).execute();
  const io = req.app.get("io");
  if (io && result?.order) {
    const { order } = result;
    io.to(`user:${order.farmer}`).emit("order:updated", order);
    io.to(`user:${order.buyer}`).emit("order:updated", order);
    if (order.serviceProvider) {
      io.to(`user:${order.serviceProvider}`).emit("order:updated", order);
      io.to(`user:${order.serviceProvider}`).emit("notification:new", {
        type: "delivery",
        title: "New delivery assigned",
        body: `Order ${order.orderNo} assigned to you for pickup.`,
        data: { order: order._id },
        createdAt: new Date(),
      });
    }
  }
  res.status(201).json(result.request || result);
});
