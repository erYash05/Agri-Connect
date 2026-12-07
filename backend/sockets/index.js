const jwt = require("jsonwebtoken");
const env = require("../config/env");
const Chat = require("../models/Chat");
const CropListing = require("../models/CropListing");
const ConnectionRequest = require("../models/ConnectionRequest");
const Notification = require("../models/Notification");

function registerSockets(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers.authorization?.replace("Bearer ", "");
      if (!token) return next(new Error("Socket authentication required"));
      if (token.startsWith("demo.")) {
        if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SOCKET !== "true") {
          return next(new Error("Demo socket tokens are disabled in production"));
        }
        const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64").toString("utf8"));
        if (!payload?.id || payload.role === "admin") {
          return next(new Error("Invalid demo socket payload"));
        }
        socket.user = { id: String(payload.id), role: String(payload.role || "farmer"), isDemo: true };
      } else {
        socket.user = jwt.verify(token, env.jwtSecret);
      }
      return next();
    } catch {
      return next(new Error("Invalid socket token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = String(socket.user.id);
    socket.join(`user:${userId}`);
    if (socket.user.role) socket.join(`role:${socket.user.role}`);
    socket.emit("socket:ready", { userId, role: socket.user.role });

    socket.on("auth:joinRole", ({ role }) => {
      if (role && role === socket.user.role) {
        socket.join(`role:${role}`);
      }
    });

    socket.on("room:join", async ({ roomId }) => {
      try {
        if (!roomId || typeof roomId !== "string") return;
        if (socket.user.role === "admin" || roomId.includes(userId) || roomId.startsWith("demo-")) {
          socket.join(roomId);
          socket.emit("room:joined", { roomId });
          return;
        }
        const match = roomId.match(/^crop:([^:]+):buyer:([^:]+)$/);
        if (match) {
          const [, cropId, buyerId] = match;
          if (buyerId === userId) {
            socket.join(roomId);
            socket.emit("room:joined", { roomId });
            return;
          }
          const crop = await CropListing.findById(cropId).select("farmer").lean();
          if (crop && String(crop.farmer) === userId) {
            socket.join(roomId);
            socket.emit("room:joined", { roomId });
            return;
          }
        }
        const [chat, conn] = await Promise.all([
          Chat.findOne({ roomId }).select("participants").lean(),
          ConnectionRequest.findOne({ roomId }).select("farmer buyer").lean(),
        ]);
        const isChatParticipant = chat?.participants?.some((p) => String(p) === userId);
        const isConnParticipant = conn && (String(conn.farmer) === userId || String(conn.buyer) === userId);
        if (isChatParticipant || isConnParticipant) {
          socket.join(roomId);
          socket.emit("room:joined", { roomId });
        }
      } catch {
        if (roomId && typeof roomId === "string" && (roomId.includes(userId) || socket.user.isDemo)) {
          socket.join(roomId);
          socket.emit("room:joined", { roomId });
        }
      }
    });

    socket.on("connection:request", async ({ farmerId, cropListingId, message }) => {
      if (!farmerId) return;
      let notification = {
        user: farmerId,
        type: "connection",
        title: "New buyer connection request",
        body: message || "A buyer wants to discuss your crop.",
        data: { cropListingId, buyerId: userId },
        createdAt: new Date(),
      };
      try {
        notification = await Notification.create(notification);
      } catch {
        // Fallback to direct socket delivery when DB is offline
      }
      io.to(`user:${farmerId}`).emit("notification:new", notification);
    });

    socket.on("buyer:connectionRequest", ({ farmerId, cropListingId, message }) => {
      const payload = { buyerId: userId, farmerId, cropListingId, message, at: new Date() };
      if (farmerId) io.to(`user:${farmerId}`).emit("farmer:connectionRequest", payload);
      socket.emit("buyer:requestSent", payload);
    });

    socket.on("farmer:connectionResponse", ({ buyerId, cropListingId, accepted, message }) => {
      const payload = { farmerId: userId, buyerId, cropListingId, accepted, message, at: new Date() };
      if (buyerId) io.to(`user:${buyerId}`).emit("buyer:connectionResponse", payload);
      socket.emit("farmer:responseSent", payload);
    });

    socket.on("buyer:bid", ({ farmerId, cropListingId, pricePerQuintal, quantityQuintal, message, roomId }) => {
      const payload = { buyerId: userId, farmerId, cropListingId, pricePerQuintal, quantityQuintal, message, roomId, at: new Date() };
      if (farmerId) io.to(`user:${farmerId}`).emit("farmer:newBid", payload);
      if (roomId) io.to(roomId).emit("bid:update", { ...payload, by: userId });
      socket.emit("buyer:bidSent", payload);
    });

    socket.on("farmer:counterOffer", ({ buyerId, cropListingId, pricePerQuintal, message, roomId }) => {
      const payload = { farmerId: userId, buyerId, cropListingId, pricePerQuintal, message, roomId, at: new Date() };
      if (buyerId) io.to(`user:${buyerId}`).emit("buyer:counterOffer", payload);
      if (roomId) io.to(roomId).emit("bid:update", { ...payload, by: userId });
      socket.emit("farmer:counterSent", payload);
    });

    socket.on("connection:response", ({ buyerId, accepted, cropListingId }) => {
      if (buyerId) {
        io.to(`user:${buyerId}`).emit("connection:response", { accepted, cropListingId, farmerId: userId });
      }
    });

    socket.on("bid:update", (payload) => {
      if (payload?.roomId) {
        io.to(payload.roomId).emit("bid:update", { ...payload, by: userId, at: new Date() });
      }
    });

    socket.on("chat:message", async ({ roomId, text, attachments = [], participants = [] }) => {
      if (!roomId || (!text && (!attachments || !attachments.length))) return;
      let emittedMessage = { sender: userId, text, attachments, createdAt: new Date() };
      try {
        const chat = await Chat.findOneAndUpdate(
          { roomId },
          {
            $setOnInsert: { roomId, participants },
            $push: { messages: { sender: userId, text, attachments } },
          },
          { upsert: true, new: true }
        );
        if (chat?.messages?.length) {
          emittedMessage = chat.messages[chat.messages.length - 1];
        }
      } catch {
        // Fallback to live socket broadcast when DB is offline
      }
      io.to(roomId).emit("chat:message", emittedMessage);
    });

    socket.on("chat:typing", ({ roomId, isTyping }) => {
      if (roomId) socket.to(roomId).emit("chat:typing", { userId, isTyping });
    });

    socket.on("delivery:update", (payload) => {
      if (payload?.roomId) io.to(payload.roomId).emit("delivery:update", { ...payload, at: new Date() });
    });
  });
}

module.exports = registerSockets;
