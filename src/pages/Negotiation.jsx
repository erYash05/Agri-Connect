import { useCallback, useEffect, useMemo, useState } from "react";
import { BadgeCheck, FileImage, Mic, Send } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { usePreferences } from "../context/PreferencesContext";
import {
  apiRequest,
  getLocalBids,
  getLocalChat,
  getLocalConnections,
  getLocalCrops,
  localAcceptBid,
  localCreateBid,
  localSendMessage,
} from "../lib/api";
import { getSocket } from "../lib/socket";

function parseRoomParts(roomId) {
  const match = String(roomId || "").match(/^crop:([^:]+):buyer:([^:]+)$/);
  if (!match) return { cropId: "", buyerId: "" };
  return { cropId: match[1], buyerId: match[2] };
}

export function Negotiation() {
  const { roomId: paramRoomId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session, socketStatus } = useAuth();
  const { pushToast } = useNotifications();
  const { t } = usePreferences();

  const decodedParamRoom = paramRoomId ? decodeURIComponent(paramRoomId) : "";
  const queryCropId = searchParams.get("cropId") || "";
  const queryFarmerId = searchParams.get("farmerId") || "";

  const [connections, setConnections] = useState([]);
  const [allBids, setAllBids] = useState([]);
  const [messages, setMessages] = useState([]);
  const [bids, setBids] = useState([]);
  const [text, setText] = useState("");
  const [offer, setOffer] = useState(4760);
  const [quantity, setQuantity] = useState(50);
  const [typingUser, setTypingUser] = useState("");
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const rooms = useMemo(() => {
    const map = new Map();
    connections.forEach((c) => {
      if (!c?.roomId) return;
      const cid = c.cropListing?._id || c.cropListing || "";
      const cropLabel = c.cropListing?.commodity
        ? `${c.cropListing.commodity}${c.cropListing.variety ? ` ${c.cropListing.variety}` : ""}`
        : "Crop Lot";
      const otherName = session?.user?.role === "farmer" ? c.buyer?.name || "Buyer" : c.farmer?.name || "Farmer";
      map.set(c.roomId, {
        roomId: c.roomId,
        cropId: String(cid),
        farmerId: String(c.farmer?._id || c.farmer || ""),
        buyerId: String(c.buyer?._id || c.buyer || ""),
        label: `${cropLabel} · ${otherName}`,
      });
    });
    allBids.forEach((b) => {
      const cid = b.cropListing?._id || b.cropListing || "";
      const bidBuyerId = b.buyer?._id || b.buyer || "";
      if (!cid || !bidBuyerId) return;
      const rId = `crop:${cid}:buyer:${bidBuyerId}`;
      if (!map.has(rId)) {
        const cropLabel = b.cropListing?.commodity || "Crop Lot";
        const otherName = session?.user?.role === "farmer" ? b.buyer?.name || "Buyer" : b.farmer?.name || "Farmer";
        map.set(rId, {
          roomId: rId,
          cropId: String(cid),
          farmerId: String(b.farmer?._id || b.farmer || ""),
          buyerId: String(bidBuyerId),
          label: `${cropLabel} · ${otherName}`,
        });
      }
    });
    return Array.from(map.values());
  }, [connections, allBids, session?.user?.role]);

  const activeRoom = useMemo(() => {
    if (decodedParamRoom) return decodedParamRoom;
    const matchedByCrop = queryCropId ? rooms.find((r) => r.cropId === queryCropId)?.roomId : "";
    if (matchedByCrop) return matchedByCrop;
    if (rooms[0]?.roomId) return rooms[0].roomId;
    const savedRoom = sessionStorage.getItem("agriconnect_last_room");
    if (savedRoom && savedRoom.startsWith("crop:")) return savedRoom;
    return "";
  }, [decodedParamRoom, queryCropId, rooms]);

  const parsedRoom = useMemo(() => parseRoomParts(activeRoom), [activeRoom]);
  const effectiveCropId = queryCropId || parsedRoom.cropId || rooms.find((r) => r.roomId === activeRoom)?.cropId || "";
  const effectiveFarmerId = queryFarmerId || rooms.find((r) => r.roomId === activeRoom)?.farmerId || "";

  useEffect(() => {
    if (activeRoom) {
      sessionStorage.setItem("agriconnect_last_room", activeRoom);
      if (!decodedParamRoom) {
        navigate(
          `/negotiate/${encodeURIComponent(activeRoom)}${effectiveCropId ? `?cropId=${encodeURIComponent(effectiveCropId)}` : ""}`,
          { replace: true }
        );
      }
    }
  }, [activeRoom, decodedParamRoom, effectiveCropId, navigate]);

  const loadDirectory = useCallback(async () => {
    if (!session?.user) return;
    if (session.offlineDemo) {
      setConnections(getLocalConnections());
      setAllBids(getLocalBids());
      return;
    }
    const [connList, bidList] = await Promise.all([
      apiRequest("/api/marketplace/connections").catch(() => []),
      apiRequest("/api/marketplace/bids").catch(() => []),
    ]);
    if (Array.isArray(connList)) setConnections(connList);
    if (Array.isArray(bidList)) setAllBids(bidList);
  }, [session]);

  const loadRoomData = useCallback(async () => {
    if (!activeRoom) {
      setMessages([]);
      setBids([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    if (!session?.user || session.offlineDemo) {
      setMessages(getLocalChat(activeRoom).messages || []);
      setBids(getLocalBids(effectiveCropId || undefined));
      setLoading(false);
      return;
    }

    try {
      const [chatData, bidData] = await Promise.all([
        apiRequest(`/api/engagement/chats/${encodeURIComponent(activeRoom)}`),
        apiRequest(`/api/marketplace/bids${effectiveCropId ? `?cropListing=${encodeURIComponent(effectiveCropId)}` : ""}`),
      ]);
      setMessages(chatData?.messages || []);
      const filteredBids = (Array.isArray(bidData) ? bidData : []).filter((b) => {
        if (!parsedRoom.buyerId) return true;
        return String(b.buyer?._id || b.buyer) === String(parsedRoom.buyerId);
      });
      setBids(filteredBids);
      if (filteredBids[0]?.pricePerQuintal) {
        setOffer(Number(filteredBids[0].pricePerQuintal));
        setQuantity(Number(filteredBids[0].quantityQuintal || 50));
      }
    } catch {
      setMessages(getLocalChat(activeRoom).messages || []);
      setBids(getLocalBids(effectiveCropId || undefined));
    } finally {
      setLoading(false);
    }
  }, [activeRoom, effectiveCropId, parsedRoom.buyerId, session]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDirectory();
      loadRoomData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadDirectory, loadRoomData]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !session?.user || !activeRoom || session?.offlineDemo) return undefined;

    socket.emit("room:join", { roomId: activeRoom });

    const onConnect = () => {
      socket.emit("room:join", { roomId: activeRoom });
    };
    const onMessage = (msg) => {
      setMessages((prev) => {
        if (msg?._id && prev.some((m) => String(m._id) === String(msg._id))) return prev;
        return [...prev, msg];
      });
      const senderId = String(msg.sender?._id || msg.sender || "");
      if (senderId && senderId !== String(session.user._id)) {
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
    const onOrderCreated = (order) => {
      pushToast({ type: "success", title: "Order created!", body: `Order ${order.orderNo} is ready in Escrow.` });
      loadRoomData();
    };

    socket.on("connect", onConnect);
    socket.on("chat:message", onMessage);
    socket.on("chat:typing", onTyping);
    socket.on("bid:update", onBidUpdate);
    socket.on("order:created", onOrderCreated);

    return () => {
      socket.off("connect", onConnect);
      socket.off("chat:message", onMessage);
      socket.off("chat:typing", onTyping);
      socket.off("bid:update", onBidUpdate);
      socket.off("order:created", onOrderCreated);
    };
  }, [activeRoom, session?.user, session?.offlineDemo, socketStatus, loadRoomData, pushToast]);

  const handleTyping = (value) => {
    setText(value);
    setUnread(0);
    if (activeRoom) {
      getSocket()?.emit("chat:typing", { roomId: activeRoom, isTyping: Boolean(value.trim()) });
    }
  };

  const sendMessage = async (attachments = [], overrideText) => {
    const body = (overrideText ?? text).trim();
    if (!body && !attachments.length) return;
    if (!session?.user) {
      pushToast({ type: "error", title: "Sign in required", body: "Please sign in to send chat messages." });
      navigate("/signin");
      return;
    }
    if (!activeRoom) {
      pushToast({ type: "error", title: "Select a crop first", body: "Open a crop in Marketplace to start negotiating." });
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
      const participants = [session.user._id, parsedRoom.buyerId, effectiveFarmerId].filter(Boolean);
      const saved = await apiRequest("/api/engagement/chats/messages", {
        method: "POST",
        body: JSON.stringify({ roomId: activeRoom, text: body, attachments, participants }),
      });
      setMessages((prev) => {
        if (saved?._id && prev.some((m) => String(m._id) === String(saved._id))) return prev;
        return [...prev, saved];
      });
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

  const submitBuyerBid = async () => {
    if (!session?.user) {
      navigate("/signin");
      return;
    }
    const targetCropId = effectiveCropId || (session.offlineDemo ? getLocalCrops()[0]?._id : "");
    if (!targetCropId) {
      pushToast({ type: "error", title: "No crop selected", body: "Choose a crop from Marketplace to place a bid." });
      return;
    }
    const priceNum = Number(offer);
    const qtyNum = Number(quantity);

    try {
      if (session.offlineDemo) {
        const bid = localCreateBid({
          cropListing: targetCropId,
          farmer: effectiveFarmerId || "demo-farmer-1",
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
            pricePerQuintal: priceNum,
            quantityQuintal: qtyNum,
            message: `Offer Rs ${priceNum}/q for ${qtyNum} q`,
          }),
        });
        setBids((prev) => [bid, ...prev]);
      }
      pushToast({ type: "success", title: "Bid sent", body: `Rs ${priceNum}/quintal submitted to farmer.` });
    } catch (err) {
      pushToast({ type: "error", title: "Bid failed", body: err.message });
    }
  };

  const sendCounterOffer = async (bidId) => {
    if (!bidId) return;
    const priceNum = Number(offer);
    const qtyNum = Number(quantity);
    try {
      const updated = await apiRequest(`/api/marketplace/bids/${bidId}/counter`, {
        method: "POST",
        body: JSON.stringify({
          pricePerQuintal: priceNum,
          quantityQuintal: qtyNum,
          message: `Counter offer: Rs ${priceNum}/q for ${qtyNum} q`,
        }),
      });
      setBids((prev) => prev.map((b) => (b._id === updated._id ? updated : b)));
      pushToast({ type: "success", title: "Counter offer sent", body: `Updated offer to Rs ${priceNum}/q.` });
    } catch (err) {
      pushToast({ type: "error", title: "Counter offer failed", body: err.message });
    }
  };

  const acceptBid = async (bidId) => {
    if (!bidId) return;
    try {
      if (session?.offlineDemo) {
        localAcceptBid(bidId);
      } else {
        const order = await apiRequest(`/api/marketplace/bids/${bidId}/accept`, { method: "POST" });
        pushToast({ type: "success", title: "Order created", body: `Order ${order.orderNo} created. Redirecting to Escrow.` });
        navigate(`/escrow?orderId=${encodeURIComponent(order._id)}`);
        return;
      }
      pushToast({ type: "success", title: "Order created", body: "Bid accepted and escrow order created." });
      navigate("/escrow");
    } catch (err) {
      pushToast({ type: "error", title: "Accept failed", body: err.message });
    }
  };

  const isFarmer = session?.user?.role === "farmer";
  const isBuyer = session?.user?.role === "buyer";
  const pendingBid = bids.find((b) => b.status === "pending");
  const counteredBid = bids.find((b) => b.status === "countered");
  const activeBid = pendingBid || counteredBid || bids[0];

  if (!activeRoom) {
    return (
      <main className="page">
        <div className="page-head">
          <div>
            <span className="eyebrow">{t.liveNegotiation}</span>
            <h1>No active negotiation room selected</h1>
          </div>
        </div>
        <div className="activity-panel">
          <p>
            {isFarmer
              ? "When a buyer sends a connection request or bid on your crop, your negotiation rooms appear here."
              : "Pick a crop in the Marketplace and click 'Negotiate' or 'Send purchase request' to open a live room."}
          </p>
          <div className="card-actions">
            <Link className="primary small" to="/marketplace">
              Open Marketplace
            </Link>
            {session?.user && (
              <Link className="secondary small" to={`/dashboard/${session.user.role}`}>
                Back to Dashboard
              </Link>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page negotiate-layout">
      <section className="chat-panel">
        <div className="chat-head">
          <div>
            <h1>{t.liveNegotiation}</h1>
            <span>Room: {activeRoom}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {rooms.length > 1 && (
              <select
                className="select-input"
                aria-label="Switch negotiation room"
                value={activeRoom}
                onChange={(e) => {
                  const chosen = rooms.find((r) => r.roomId === e.target.value);
                  navigate(`/negotiate/${encodeURIComponent(e.target.value)}${chosen?.cropId ? `?cropId=${encodeURIComponent(chosen.cropId)}` : ""}`);
                }}
              >
                {rooms.map((r) => (
                  <option key={r.roomId} value={r.roomId}>
                    {r.label}
                  </option>
                ))}
              </select>
            )}
            <BadgeCheck />
          </div>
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
        <h2>{isFarmer ? "Farmer Offer Controls" : "Buyer Bid Controls"}</h2>
        <div className="offer-value">Rs {offer}/q</div>
        <input
          type="range"
          min="1500"
          max="10000"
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

        {isBuyer && (
          <>
            <button type="button" className="primary full" onClick={submitBuyerBid}>
              {t.sendLiveBid}
            </button>
            {counteredBid && !session?.offlineDemo && (
              <button type="button" className="secondary full" onClick={() => acceptBid(counteredBid._id)}>
                Accept farmer counter (Rs {counteredBid.pricePerQuintal}/q)
              </button>
            )}
          </>
        )}

        {isFarmer && (
          <>
            {pendingBid ? (
              <button type="button" className="primary full" onClick={() => acceptBid(pendingBid._id)}>
                {t.acceptOffer} (Rs {pendingBid.pricePerQuintal}/q)
              </button>
            ) : (
              <div className="empty-state">Waiting for buyer to place a bid on this lot.</div>
            )}
            {activeBid && !["accepted", "rejected"].includes(activeBid.status) && !session?.offlineDemo && (
              <button type="button" className="secondary full" onClick={() => sendCounterOffer(activeBid._id)}>
                Send counter offer (Rs {offer}/q)
              </button>
            )}
          </>
        )}

        {!isBuyer && !isFarmer && (
          <div className="empty-state">Sign in as a Buyer or Farmer to place or accept bids.</div>
        )}

        <div className="mini-list">
          <span>Unread: {unread}</span>
          <span>Socket: {socketStatus}</span>
          <span>Bids in room: {bids.length}</span>
        </div>

        {bids.slice(0, 4).map((b) => (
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
