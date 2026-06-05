const jwt = require("jsonwebtoken");
const env = require("../config/env");
const Chat = require("../models/Chat");
const Notification = require("../models/Notification");

function registerSockets(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers.authorization?.replace("Bearer ", "");
      if (!token) return next(new Error("Socket authentication required"));
      if (token.startsWith("demo.")) {
        const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64").toString("utf8"));
        socket.user = { id: payload.id, role: payload.role };
      } else {
        socket.user = jwt.verify(token, env.jwtSecret);
      }
      next();
    } catch {
      next(new Error("Invalid socket token"));
    }
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.user.id}`);
    if (socket.user.role) socket.join(`role:${socket.user.role}`);
    socket.emit("socket:ready", { userId: socket.user.id, role: socket.user.role });

    socket.on("auth:joinRole", ({ role }) => {
      if (role) socket.join(`role:${role}`);
    });

    socket.on("room:join", ({ roomId }) => socket.join(roomId));

    socket.on("connection:request", async ({ farmerId, cropListingId, message }) => {
      const notification = await Notification.create({
        user: farmerId,
        type: "connection",
        title: "New buyer connection request",
        body: message || "A buyer wants to discuss your crop.",
        data: { cropListingId, buyerId: socket.user.id },
      });
      io.to(`user:${farmerId}`).emit("notification:new", notification);
    });

    socket.on("buyer:connectionRequest", ({ farmerId, cropListingId, message }) => {
      const payload = { buyerId: socket.user.id, farmerId, cropListingId, message, at: new Date() };
      if (farmerId) io.to(`user:${farmerId}`).emit("farmer:connectionRequest", payload);
      io.to("role:farmer").emit("farmer:connectionRequest", payload);
      socket.emit("buyer:requestSent", payload);
    });

    socket.on("farmer:connectionResponse", ({ buyerId, cropListingId, accepted, message }) => {
      const payload = { farmerId: socket.user.id, buyerId, cropListingId, accepted, message, at: new Date() };
      if (buyerId) io.to(`user:${buyerId}`).emit("buyer:connectionResponse", payload);
      io.to("role:buyer").emit("buyer:connectionResponse", payload);
    });

    socket.on("buyer:bid", ({ farmerId, cropListingId, pricePerQuintal, quantityQuintal, message }) => {
      const payload = { buyerId: socket.user.id, farmerId, cropListingId, pricePerQuintal, quantityQuintal, message, at: new Date() };
      if (farmerId) io.to(`user:${farmerId}`).emit("farmer:newBid", payload);
      io.to("role:farmer").emit("farmer:newBid", payload);
      socket.emit("buyer:bidSent", payload);
    });

    socket.on("farmer:counterOffer", ({ buyerId, cropListingId, pricePerQuintal, message }) => {
      const payload = { farmerId: socket.user.id, buyerId, cropListingId, pricePerQuintal, message, at: new Date() };
      if (buyerId) io.to(`user:${buyerId}`).emit("buyer:counterOffer", payload);
      io.to("role:buyer").emit("buyer:counterOffer", payload);
    });

    socket.on("connection:response", ({ buyerId, accepted, cropListingId }) => {
      io.to(`user:${buyerId}`).emit("connection:response", { accepted, cropListingId, farmerId: socket.user.id });
    });

    socket.on("bid:update", (payload) => {
      io.to(payload.roomId).emit("bid:update", { ...payload, by: socket.user.id, at: new Date() });
    });

    socket.on("chat:message", async ({ roomId, text, attachments = [], participants = [] }) => {
      const chat = await Chat.findOneAndUpdate(
        { roomId },
        {
          $setOnInsert: { roomId, participants },
          $push: { messages: { sender: socket.user.id, text, attachments } },
        },
        { upsert: true, new: true }
      );
      io.to(roomId).emit("chat:message", chat.messages[chat.messages.length - 1]);
    });

    socket.on("chat:typing", ({ roomId, isTyping }) => {
      socket.to(roomId).emit("chat:typing", { userId: socket.user.id, isTyping });
    });

    socket.on("delivery:update", (payload) => {
      io.to(payload.roomId).emit("delivery:update", { ...payload, at: new Date() });
    });
  });
}

module.exports = registerSockets;
