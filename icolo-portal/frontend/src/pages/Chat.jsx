import { useEffect, useRef, useState } from "react";
import api from "../api.js";

const CHANNELS = ["general", "engineering", "operations", "random"];

export default function Chat() {
  const [channel, setChannel] = useState("general");
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const endRef = useRef(null);

  async function load() {
    const { data } = await api.get("/messages", { params: { channel } });
    setMessages(data);
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 4000); // simple polling
    return () => clearInterval(t);
  }, [channel]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    if (!text.trim()) return;
    await api.post("/messages", { channel, text });
    setText("");
    load();
  }

  return (
    <>
      <div className="page-head">
        <h1>Team Chat</h1>
        <p>Quick, channel-based chat. (Polls every few seconds for now.)</p>
      </div>

      <div className="chat-wrap">
        <div className="channels">
          {CHANNELS.map((c) => (
            <button key={c} className={channel === c ? "active" : ""} onClick={() => setChannel(c)}>
              # {c}
            </button>
          ))}
        </div>
        <div className="chat-main">
          <div className="messages">
            {messages.length === 0 && <p className="empty">No messages in #{channel} yet.</p>}
            {messages.map((m) => (
              <div className="msg" key={m._id}>
                <div className="who">
                  {m.sender?.name || "Unknown"} ·{" "}
                  {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
                <div className="bubble">{m.text}</div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="chat-input">
            <input className="input" placeholder={`Message #${channel}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()} />
            <button className="btn" onClick={send}>Send</button>
          </div>
        </div>
      </div>
    </>
  );
}
