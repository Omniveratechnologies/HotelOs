import React, { useState, useRef, useEffect } from "react";
import { useHotelOS } from "../../../hooks/useHotelOS.js";

const quickReplies = [
  "How many rooms are occupied?",
  "Any pending service requests?",
  "Show food order status",
  "Which rooms are available?",
];

export default function Chatbot({
  isOpen,
  setIsOpen,
  rooms,
  serviceRequests,
  foodOrders,
}) {
  const { guests, stats } = useHotelOS();
  const hotelName = stats?.hotelName;
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I'm your HotelOS AI assistant. I can help you check room status, manage requests, and answer any hotel operations questions. How can I help you today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- `messages` intentionally triggers auto-scroll but is not read inside the effect body
  }, [messages]);

  const buildLocalReply = (prompt) => {
    const q = prompt.toLowerCase();
    const totalRooms = rooms.length;
    const occupied = rooms.filter((r) => r.status === "occupied").length;
    const available = rooms.filter((r) => r.status === "available").length;
    const cleaning = rooms.filter((r) => r.status === "cleaning").length;
    const pendingReqs = serviceRequests.filter(
      (r) =>
        !["COMPLETED", "CANCELLED"].includes(
          String(r.status || "").toUpperCase(),
        ),
    );
    const pendingOrders = foodOrders.filter(
      (o) =>
        !["DELIVERED", "CANCELLED"].includes(
          String(o.status || "").toUpperCase(),
        ),
    );

    if (q.includes("room") || q.includes("occupan") || q.includes("availab")) {
      const availList = rooms
        .filter((r) => r.status === "available")
        .slice(0, 8)
        .map(
          (r) =>
            `Room ${r.roomNumber || r.number || r.room || "N/A"} (${r.type})`,
        )
        .join(", ");
      return `${hotelName || "Hotel"} status: ${occupied}/${totalRooms} occupied, ${available} available, ${cleaning} cleaning.${availList ? ` Ready rooms: ${availList}.` : ""}`;
    }
    if (
      q.includes("request") ||
      q.includes("housekeep") ||
      q.includes("service")
    ) {
      if (!pendingReqs.length)
        return "There are no pending service requests right now.";
      return `${pendingReqs.length} open request(s): ${pendingReqs
        .slice(0, 5)
        .map(
          (r) =>
            `${r.type} (Room ${r.roomNumber || r.number || r.room || "N/A"}: ${r.status})`,
        )
        .join("; ")}.`;
    }
    if (q.includes("food") || q.includes("order") || q.includes("kitchen")) {
      if (!pendingOrders.length)
        return "There are no active food orders right now.";
      return `${pendingOrders.length} active food order(s): ${pendingOrders
        .slice(0, 5)
        .map(
          (o) =>
            `Room ${o.roomNumber || o.number || o.room || "Table"} (${o.status})`,
        )
        .join("; ")}.`;
    }
    if (q.includes("guest") || q.includes("check")) {
      return `Currently ${guests.length} registered guest profile(s) and ${occupied} occupied room(s) at ${hotelName || "the property"}.`;
    }
    return `${hotelName || "Hotel"} live summary: ${occupied}/${totalRooms} rooms occupied (${available} available, ${cleaning} cleaning), ${pendingReqs.length} pending service request(s), and ${pendingOrders.length} active food order(s). Ask about rooms, guests, service requests, or food orders.`;
  };

  const send = async (text) => {
    const msg = text || input.trim();
    if (!msg || loading) return;
    setInput("");

    const userMsg = { id: crypto.randomUUID(), role: "user", content: msg };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const reply = buildLocalReply(msg);
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", content: reply },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-brand-900 hover:bg-brand-800 fixed right-6 bottom-6 z-40 flex h-14 w-14 items-center justify-center rounded-full shadow-2xl transition-all hover:scale-105"
      >
        {isOpen ? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2"
            className="h-6 w-6"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <span className="text-2xl">🤖</span>
        )}
        {!isOpen &&
          serviceRequests.filter((r) => r.status === "requested").length >
            0 && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              {serviceRequests.filter((r) => r.status === "requested").length}
            </span>
          )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed right-6 bottom-24 z-40 flex h-[500px] w-96 flex-col rounded-2xl border border-gray-100 bg-white shadow-2xl">
          {/* Header */}
          <div className="bg-brand-900 flex items-center gap-3 rounded-t-2xl px-4 py-3">
            <div className="bg-primary-400 flex h-9 w-9 items-center justify-center rounded-xl text-lg">
              🤖
            </div>
            <div>
              <div className="text-sm font-bold text-white">HotelOS AI</div>
              <div className="flex items-center gap-1 text-xs text-white/50">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-400" />
                Online · Powered by Claude
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="ml-auto text-white/40 transition-colors hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-4 w-4"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 scrollbar-thin space-y-3 overflow-y-auto p-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.role === "assistant" && (
                  <div className="bg-brand-900 mt-0.5 mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm">
                    🤖
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-3 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-brand-900 rounded-br-sm text-white"
                      : "rounded-bl-sm bg-gray-100 text-gray-800"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-brand-900 mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm">
                  🤖
                </div>
                <div className="flex gap-1 rounded-2xl rounded-bl-sm bg-gray-100 px-4 py-3">
                  <span
                    className="h-2 w-2 animate-bounce rounded-full bg-gray-400"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="h-2 w-2 animate-bounce rounded-full bg-gray-400"
                    style={{ animationDelay: "150ms" }}
                  />
                  <span
                    className="h-2 w-2 animate-bounce rounded-full bg-gray-400"
                    style={{ animationDelay: "300ms" }}
                  />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Replies */}
          {messages.length <= 2 && (
            <div className="flex flex-wrap gap-1.5 px-3 pb-2">
              {quickReplies.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="hover:bg-brand-900 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] text-gray-600 transition-colors hover:text-white"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="border-t border-gray-100 p-3">
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Ask about rooms, guests, orders..."
                className="focus:border-primary-400 focus:ring-primary-400 flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:ring-1 focus:outline-hidden"
                disabled={loading}
              />
              <button
                onClick={() => send()}
                disabled={loading || !input.trim()}
                className="bg-brand-900 hover:bg-brand-800 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  className="h-4 w-4"
                >
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
