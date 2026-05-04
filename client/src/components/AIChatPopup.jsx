import { useEffect, useRef, useState } from "react";
import api from "../services/api";

export default function AIChatPopup({ onClose }) {
  const bottomRef = useRef(null);

  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: "Hi, I'm your SkillSwap AI assistant.\nAsk me about coding, learning paths, sessions, video-call unlocks, credits, or SkillSwap features.",
      suggestions: [
        "Explain React simply",
        "How does SkillSwap work?",
        "How do I unlock video calls?",
      ],
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (customText) => {
    const userText = (customText || input).trim();
    if (!userText || loading) return;

    setMessages((prev) => [...prev, { sender: "user", text: userText }]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.post("/ai/custom-chat/", {
        message: userText,
      });

      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text:
              res.data.reply ||
              "I don't have a clear answer for that yet. Try asking it another way.",
            suggestions: res.data.suggestions || [],
          },
        ]);
        setLoading(false);
      }, 600);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "Sorry, I couldn't get an answer right now. Please try again.",
          suggestions: ["Explain React simply", "How does SkillSwap work?"],
        },
      ]);
      setLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setInput(suggestion);
    sendMessage(suggestion);
  };

  return (
    <div className="ai-popup-overlay">
      <div className="ai-popup-header">
        <div>
          <strong>SkillSwap AI</strong>
          <p>Ask coding or SkillSwap questions anytime</p>
        </div>

        <button type="button" onClick={onClose} aria-label="Close chat">
          x
        </button>
      </div>

      <div className="ai-popup-body">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`ai-message-wrap ${
              msg.sender === "user" ? "user-wrap" : "bot-wrap"
            }`}
          >
            <div
              className={`ai-message ${
                msg.sender === "user" ? "user-message" : "bot-message"
              }`}
            >
              {msg.text}
            </div>

            {msg.sender === "ai" &&
              msg.suggestions &&
              msg.suggestions.length > 0 && (
                <div className="ai-suggestions">
                  {msg.suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSuggestionClick(suggestion)}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
          </div>
        ))}

        {loading && (
          <div className="ai-message bot-message typing-bubble">
            <span></span>
            <span></span>
            <span></span>
          </div>
        )}

        <div ref={bottomRef}></div>
      </div>

      <div className="ai-popup-input">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          placeholder="Type your question..."
        />

        <button
          className="primary-btn"
          onClick={() => sendMessage()}
          disabled={loading}
        >
          {loading ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
}
