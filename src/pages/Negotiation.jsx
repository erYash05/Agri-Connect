import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, FileImage, Mic, Send } from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { usePreferences } from "../context/PreferencesContext";
import {
  apiRequest,
  getLocalBids,
  getLocalChat,
  getLocalCrops,
  localAcceptBid,
  localCreateBid,
  localSendMessage,
} from "../lib/api";
import { getSocket } from "../lib/socket";

export function Negotiation() {
  const { roomId: paramRoomId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session, socketStatus } = useAuth();
  const { pushToast } = useNotifications();
  const { t } = usePreferences();

  const cropId = searchParams.get("cropId") || "";
  const farmerId = searchParams.get("farmerId") || "";
  const activeRoom = paramRoomId ? decodeURIComponent(paramRoomId) : `demo-room-${session?.user?._id || "guest"}`;

  const [messages, setMessages] = useState([]);
  const [bids, setBids] = useState([]);
  const [text, setText] = useState("");
  const [offer, setOffer] = useState(4760);
  const [quantity, setQuantity] = useState(50);
  const [typingUser, setTypingUser] = useState("");
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadRoomData = useCallback(async () => {
    setLoading(true);
    if (!session?.user || session.offlineDemo) {
      setMessages(getLocalChat(activeRoom).messages || []);
      setBids(getLocalBids(cropId || undefined));
      setLoading(false);
      return;
    }

    try {
      const [chatData, bidData] = await Promise.all([
        apiRequest(`/api/engagement/chats/${encodeURIComponent(activeRoom)}`),
        apiRequest(`/api/marketplace/bids${cropId ? `?cropListing=${encodeURIComponent(cropId)}` : ""}`),
      ]);
      setMessages(chatData?.messages || []);
      setBids(Array.isArray(bidData) ? bidData : []);
    } catch {
      setMessages(getLocalChat(activeRoom).messages || []);
      setBids(getLocalBids(cropId || undefined));
    } finally {
      setLoading(false);
    }
  }, [activeRoom, cropId, session]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRoomData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadRoomData]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !session?.user) return undefined;

    socket.emit("room:join", { roomId: activeRoom });

    const onMessage = (msg) => {
      setMessages((prev) => [...prev, msg]);
      if (String(msg.sender?._id || msg.sender) !== String(session.user._id)) {
        setUnread((u) => u + 1);
      }
    };
    const onTyping = ({ userId, isTyping }) => {
      if (String(userId) !== String(session.user._id)) {
        setTypingUser(isTyping ? "Participant is typing..." : "");
      }
    };
    const onBidUpdate = (payload) => {
      pushToast({ type: "info", title: "Live bid update", body: `Rs ${payload.pricePerQuintal}/q` });
      loadRoomData();
    };

    socket.on("chat:message", onMessage);
    socket.on("chat:typing", onTyping);
    socket.on("bid:update", onBidUpdate);

    return () => {
      socket.off("chat:message", onMessage);
      socket.off("chat:typing", onTyping);
      socket.off("bid:update", onBidUpdate);
    };
  }, [activeRoom, session?.user, loadRoomData, pushToast]);

  const handleTyping = (value) => {
    setText(value);
    setUnread(0);
    getSocket()?.emit("chat:typing", { roomId: activeRoom, isTyping: Boolean(value.trim()) });
  };

  const sendMessage = async (attachments = [], overrideText) => {
    const body = (overrideText ?? text).trim();
    if (!body && !attachments.length) return;
    if (!session?.user) {
      pushToast({ type: "error", title: "Sign in required", body: "Please sign in to send chat messages." });
      return;
    }

    setText("");
    getSocket()?.emit("chat:typing", { roomId: activeRoom, isTyping: false });

    if (session.offlineDemo) {
      const msg = localSendMessage(activeRoom, body, attachments);
      setMessages((prev) => [...prev, msg]);
      return;
    }

    try {
      const saved = await apiRequest("/api/engagement/chats/messages", {
        method: "POST",
        body: JSON.stringify({ roomId: activeRoom, text: body, attachments }),
      });
      getSocket()?.emit("chat:message", { roomId: activeRoom, text: body, attachments });
      setMessages((prev) => [...prev, saved]);
    } catch (err) {
      pushToast({ type: "error", title: "Message failed", body: err.message });
    }
  };

  const handleAttachment = async (type) => {
    const label = type === "voice" ? "voice-note.webm" : "crop-photo.jpg";
    if (!session?.user || session.offlineDemo) {
      await sendMessage([{ url: `https://storage.agriconnect.local/${type}/${label}`, type }], `Sent ${type} attachment`);
      return;
    }
    try {
      const intent = await apiRequest("/api/uploads/intent", {
        method: "POST",
        body: JSON.stringify({ fileName: label, type }),
      });
      await sendMessage([{ url: intent.url, type: type === "voice" ? "voice" : "image" }], `Shared ${type} attachment (${intent.uploadId})`);
    } catch (err) {
      pushToast({ type: "error", title: "Attachment failed", body: err.message });
    }
  };

  const submitBid = async () => {
    if (!session?.user) {
      navigate("/signin");
      return;
    }
    const targetCropId = cropId || getLocalCrops()[0]?._id;
    const priceNum = Number(offer);
    const qtyNum = Number(quantity);

    try {
      if (session.offlineDemo) {
        const bid = localCreateBid({
          cropListing: targetCropId,
          farmer: farmerId || "demo-farmer-1",
          pricePerQuintal: priceNum,
          quantityQuintal: qtyNum,
          message: `Offer Rs ${priceNum}/q for ${qtyNum} q`,
        });
        setBids((prev) => [bid, ...prev]);
      } else {
        const bid = await apiRequest("/api/marketplace/bids", {
          method: "POST",
          body: JSON.stringify({
            cropListing: targetCropId,
            farmer: farmerId || undefined,
            pricePerQuintal: priceNum,
            quantityQuintal: qtyNum,
            message: `Offer Rs ${priceNum}/q for ${qtyNum} q`,
          }),
        });
        setBids((prev) => [bid, ...prev]);
      }
      getSocket()?.emit("buyer:bid", {
        farmerId,
        cropListingId: targetCropId,
        pricePerQuintal: priceNum,
        quantityQuintal: qtyNum,
        roomId: activeRoom,
        message: `Live bid: Rs ${priceNum}/q`,
      });
      pushToast({ type: "success", title: "Bid sent", body: `Rs ${priceNum}/quintal submitted.` });
    } catch (err) {
      pushToast({ type: "error", title: "Bid failed", body: err.message });
    }
  };

  const acceptLatestBid = async (bidId) => {
    if (!bidId) return;
    try {
      if (session?.offlineDemo) {
        localAcceptBid(bidId);
      } else {
        await apiRequest(`/api/marketplace/bids/${bidId}/accept`, { method: "POST" });
      }
      pushToast({ type: "success", title: "Order created", body: "Bid accepted and escrow order created." });
      loadRoomData();
      navigate("/escrow");
    } catch (err) {
      pushToast({ type: "error", title: "Accept failed", body: err.message });
    }
  };

  const pendingBid = bids.find((b) => b.status === "pending");

  return (
    <main className="page negotiate-layout">
      <section className="chat-panel">
        <div className="chat-head">
          <div>
            <h1>{t.liveNegotiation}</h1>
            <span>Socket room: {activeRoom}</span>
          </div>
          <BadgeCheck />
        </div>

        <div className="messages" onClick={() => setUnread(0)}>
          {loading ? (
            <div className="empty-state">Loading negotiation history...</div>
          ) : messages.length === 0 ? (
            <div className="empty-state">No messages yet. Start negotiating price, moisture verification, or pickup.</div>
          ) : (
            messages.map((message, idx) => {
              const senderId = String(message.sender?._id || message.sender || "");
              const isMine = session?.user && senderId === String(session.user._id);
              const senderName = message.sender?.name || (isMine ? session.user.name : "Participant");
              return (
                <div className={`message ${isMine ? "buyer" : "farmer"}`} key={message._id || `${idx}-${message.createdAt}`}>
                  <b>{senderName}</b>
                  <p>{message.text}</p>
                  <span>{message.createdAt ? new Date(message.createdAt).toLocaleTimeString() : ""}</span>
                </div>
              );
            })
          )}
          {typingUser && <div className="typing">{typingUser}</div>}
        </div>

        <form
          className="compose"
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
        >
          <button type="button" className="icon-button" onClick={() => handleAttachment("image")} aria-label="Attach image">
            <FileImage size={18} />
          </button>
          <button type="button" className="icon-button" onClick={() => handleAttachment("voice")} aria-label="Attach voice note">
            <Mic size={18} />
          </button>
          <input
            placeholder="Discuss price, quality, pickup..."
            value={text}
            onChange={(e) => handleTyping(e.target.value)}
          />
          <button type="submit" className="primary small" aria-label="Send message">
            <Send size={17} />
          </button>
        </form>
      </section>

      <aside className="offer-panel">
        <h2>Counter offer / Bid</h2>
        <div className="offer-value">Rs {offer}/q</div>
        <input
          type="range"
          min="2000"
          max="8000"
          step="10"
          value={offer}
          onChange={(event) => setOffer(Number(event.target.value))}
        />
        <label style={{ color: "var(--muted)", fontWeight: 700, fontSize: "0.88rem" }}>
          Quantity (quintals)
          <input
            type="number"
            min="1"
            className="filter-input"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
        </label>
        <button type="button" className="primary full" onClick={submitBid}>
          {t.sendLiveBid}
        </button>
        {pendingBid && session?.user?.role === "farmer" && (
          <button type="button" className="secondary full" onClick={() => acceptLatestBid(pendingBid._id)}>
            {t.acceptOffer} (Rs {pendingBid.pricePerQuintal}/q)
          </button>
        )}
        <div className="mini-list">
          <span>Unread: {unread}</span>
          <span>Socket: {socketStatus}</span>
          <span>Bids in room: {bids.length}</span>
        </div>
        {bids.slice(0, 3).map((b) => (
          <div className="socket-event" key={b._id}>
            <b>
              Rs {b.pricePerQuintal}/q ({b.quantityQuintal} q)
            </b>
            <span>Status: {b.status}</span>
          </div>
        ))}
      </aside>
    </main>
  );
}
