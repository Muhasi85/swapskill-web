import { useEffect, useRef, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function Messages() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const userName = localStorage.getItem("userName") || "You";

  const fetchMessages = async () => {
    try {
      const r = await api.get("/messages/");
      setMessages(r.data);
    } catch { }
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 8000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim()) return;
    setLoading(true);
    try {
      await api.post("/messages/", { message: input.trim() });
      setInput("");
      await fetchMessages();
    } catch { } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const formatTime = (ts) => {
    if (!ts) return "";
    const d = new Date(ts);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <Layout>
      <div className="section-title">
        <h2>Community Messages</h2>
        <p>Chat with the SkillSwap community. Messages auto-refresh every 8 seconds.</p>
      </div>

      <div className="panel-card chat-container">
        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="empty-hint" style={{ textAlign: "center", padding: "40px 0" }}>
              No messages yet. Start the conversation!
            </div>
          )}
          {messages.map((m) => {
            const isMe = m.sender_name === userName;
            return (
              <div key={m.id} className={`chat-bubble-row${isMe ? " me" : ""}`}>
                {!isMe && <div className="chat-avatar">{m.sender_name[0]?.toUpperCase()}</div>}
                <div className={`chat-bubble${isMe ? " mine" : ""}`}>
                  {!isMe && <p className="chat-sender">{m.sender_name}</p>}
                  <p className="chat-text">{m.message}</p>
                  <p className="chat-time">{formatTime(m.timestamp)}</p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <div className="chat-input-row">
          <textarea
            className="chat-input"
            rows={2}
            placeholder="Type a message... (Enter to send)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
          />
          <button className="primary-btn" onClick={send} disabled={loading}>
            {loading ? "..." : "Send"}
          </button>
        </div>
      </div>
    </Layout>
  );
}
