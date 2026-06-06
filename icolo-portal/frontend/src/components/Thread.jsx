import { useEffect, useRef, useState } from "react";
import { useUser } from "../context/UserContext.jsx";

export default function Thread({ messages, onSend, placeholder = "Message…" }) {
  const { user } = useUser();
  const [text, setText] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    if (!text.trim()) return;
    await onSend(text.trim());
    setText("");
  }

  return (
    <div className="thread">
      <div className="thread-msgs">
        {messages.length === 0 && (
          <p className="empty" style={{ padding: 8 }}>No messages yet.</p>
        )}
        {messages.map((m) => {
          const mine = (m.sender?._id || m.sender) === user._id;
          return (
            <div key={m._id} className={`thread-msg ${mine ? "mine" : ""}`}>
              <div className="who">{m.sender?.name || "—"}{m.sender?.role === "admin" ? " · admin" : ""}</div>
              <div className="b">{m.text}</div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <div className="thread-input">
        <input
          className="input"
          placeholder={placeholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <button className="btn" onClick={send}>Send</button>
      </div>
    </div>
  );
}
