import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api.js";

export default function NotificationBell() {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  async function load() {
    try {
      const { data } = await api.get("/notifications");
      setData(data);
    } catch {
      /* ignore (e.g. no acting user yet) */
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // poll every 15s
    return () => clearInterval(t);
  }, []);

  // Close on outside click
  useEffect(() => {
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function openItem(n) {
    if (!n.read) {
      await api.patch(`/notifications/${n._id}/read`);
    }
    setOpen(false);
    if (n.link) navigate(n.link);
    load();
  }

  async function markAll() {
    await api.patch("/notifications/read-all");
    load();
  }

  return (
    <div className="bell-wrap" ref={ref}>
      <button className="bell" onClick={() => setOpen((o) => !o)} title="Notifications">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {data.unread > 0 && <span className="bell-badge">{data.unread}</span>}
      </button>

      {open && (
        <div className="dropdown">
          <div className="row between" style={{ padding: "10px 12px", borderBottom: "1px solid var(--line)" }}>
            <span className="mono">Notifications</span>
            {data.unread > 0 && (
              <button className="btn ghost sm" onClick={markAll}>Mark all read</button>
            )}
          </div>
          <div className="dropdown-list">
            {data.items.length === 0 && <p className="empty" style={{ padding: 20 }}>Nothing yet.</p>}
            {data.items.map((n) => (
              <div
                key={n._id}
                className={`notif ${n.read ? "" : "unread"}`}
                onClick={() => openItem(n)}
              >
                <div style={{ fontSize: 13 }}>{n.text}</div>
                <div className="mono" style={{ marginTop: 3 }}>
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
