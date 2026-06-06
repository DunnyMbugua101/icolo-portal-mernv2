import { useEffect, useState, useRef } from "react";
import api from "../api.js";
import { useUser } from "../context/UserContext.jsx";
import { initials, avatarStyle } from "../lib/avatar.js";

export default function Messages() {
  const { user } = useUser();
  const [convos, setConvos] = useState([]);
  const [active, setActive] = useState(null); // selected convo object
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const endRef = useRef(null);

  async function loadConvos() {
    try {
      const { data } = await api.get("/inbox");
      setConvos(data);
      return data;
    } catch {
      return [];
    }
  }

  useEffect(() => { loadConvos(); }, []);

  async function loadThread(c) {
    if (!c) return;
    if (c.kind === "idea") {
      const { data } = await api.get(`/ideas/${c.refId}/messages`);
      setMessages(data.messages || []);
    } else {
      const { data } = await api.get(`/gigs/${c.refId}/messages`, {
        params: { applicant: c.applicantId },
      });
      setMessages(data || []);
    }
  }

  async function open(c) {
    setActive(c);
    await loadThread(c);
  }

  // Light polling of the open thread + convo list
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => { loadThread(active); loadConvos(); }, 5000);
    return () => clearInterval(t);
  }, [active]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send() {
    if (!text.trim() || !active) return;
    if (active.kind === "idea") {
      await api.post(`/ideas/${active.refId}/messages`, { text });
    } else {
      await api.post(`/gigs/${active.refId}/messages`, {
        applicant: active.applicantId, text,
      });
    }
    setText("");
    await loadThread(active);
    loadConvos();
  }

  return (
    <>
      <div className="page-head">
        <h1>Messages</h1>
        <p>Your private conversations — idea reviews with admins and gig chats.</p>
      </div>

      <div className="inbox">
        <div className="inbox-list">
          {convos.length === 0 && (
            <p className="empty" style={{ padding: 24 }}>
              No conversations yet. They appear when an admin reviews your idea,
              or when you chat about a gig.
            </p>
          )}
          {convos.map((c) => (
            <div
              key={c.key}
              className={`convo ${active?.key === c.key ? "active" : ""}`}
              onClick={() => open(c)}
            >
              <span className="avatar" style={avatarStyle(c.counterpart)}>
                {initials(c.counterpart)}
              </span>
              <div className="meta">
                <div className="t">{c.counterpart}</div>
                <div className="last">
                  <span className="mono" style={{ marginRight: 6 }}>
                    {c.kind === "idea" ? "idea" : "gig"}
                  </span>
                  {c.title}
                </div>
                <div className="last">{c.last.text}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="inbox-pane">
          {!active ? (
            <div className="inbox-empty">Select a conversation</div>
          ) : (
            <>
              <div className="inbox-pane-head row between">
                <div className="row">
                  <span className="avatar sm" style={avatarStyle(active.counterpart)}>
                    {initials(active.counterpart)}
                  </span>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>{active.counterpart}</div>
                    <div className="mono">
                      {active.kind === "idea" ? "Idea" : "Gig"} · {active.title}
                    </div>
                  </div>
                </div>
              </div>

              <div className="messages">
                {messages.length === 0 && <p className="empty">No messages yet.</p>}
                {messages.map((m) => {
                  const mine = (m.sender?._id || m.sender) === user._id;
                  return (
                    <div key={m._id} className={`thread-msg ${mine ? "mine" : ""}`}
                      style={{ maxWidth: "82%" }}>
                      <div className="who">{m.sender?.name}</div>
                      <div className="b">{m.text}</div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              <div className="chat-input">
                <input className="input" placeholder="Write a message…"
                  value={text} onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()} />
                <button className="btn" onClick={send}>Send</button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
