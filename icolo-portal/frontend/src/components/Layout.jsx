import { NavLink } from "react-router-dom";
import { useState } from "react";
import { useUser } from "../context/UserContext.jsx";
import NotificationBell from "./NotificationBell.jsx";
import { initials, avatarStyle } from "../lib/avatar.js";

const I = {
  home: <path d="M3 10.5 12 3l9 7.5V21H3z M9 21v-6h6v6" />,
  bulb: <path d="M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3 11c.6.5 1 1.2 1 2h4c0-.8.4-1.5 1-2a6 6 0 0 0-3-11z" />,
  bag: <path d="M6 7V6a3 3 0 0 1 6 0v1 M6 7h12l-1 13H7z M9 7h6" />,
  cal: <path d="M4 5h16v15H4z M4 9h16 M8 3v4 M16 3v4" />,
  hash: <path d="M9 4 7 20 M17 4l-2 16 M4 9h16 M3 15h16" />,
  mail: <path d="M3 6h18v12H3z M3 7l9 6 9-6" />,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />,
  trophy: <path d="M8 21h8 M12 17v4 M5 4h14l-1 9a5 5 0 0 1-10 0z M5 4a2 2 0 0 0-2 2v1h3 M19 4a2 2 0 0 1 2 2v1h-3" />,
};
function Icon({ d }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeLinecap="round" strokeLinejoin="round">{d}</svg>
  );
}

const links = [
  { to: "/", label: "Home", icon: I.home, end: true },
  { to: "/ideas", label: "Innovations", icon: I.bulb },
  { to: "/leaderboard", label: "Leaderboard", icon: I.trophy },
  { to: "/gigs", label: "Gig Center", icon: I.bag },
  { to: "/messages", label: "Messages", icon: I.mail },
  { to: "/chat", label: "Team Chat", icon: I.hash },
  { to: "/calendar", label: "Calendar", icon: I.cal },
];

function Avatar({ name, size }) {
  return <span className={`avatar ${size || ""}`} style={avatarStyle(name)}>{initials(name)}</span>;
}

function Gate() {
  const { users, selectUser, createUser } = useUser();
  const [mode, setMode] = useState("pick");
  const [form, setForm] = useState({ name: "", password: "", department: "" });
  const [err, setErr] = useState("");

  async function handleCreate() {
    try {
      setErr("");
      if (!form.name || !form.password) return setErr("Name and password are required.");
      await createUser(form);
    } catch (e) {
      setErr(e?.response?.data?.error || "Could not create user");
    }
  }

  return (
    <div className="center-screen">
      <div className="gate">
        <div className="brand"><span className="dot" /> <span>iKazi</span></div>
        <p className="muted" style={{ marginTop: -14, marginBottom: 22, fontSize: 14 }}>
          No login yet — pick who you are, or create an account.
        </p>

        <div className="row" style={{ marginBottom: 16 }}>
          <button className={`btn sm ${mode === "pick" ? "" : "ghost"}`} onClick={() => setMode("pick")}>
            Choose user
          </button>
          <button className={`btn sm ${mode === "new" ? "" : "ghost"}`} onClick={() => setMode("new")}>
            New account
          </button>
        </div>

        {mode === "pick" ? (
          users.length === 0 ? (
            <div className="card"><p className="empty">No users yet — create one.</p></div>
          ) : (
            <div className="card" style={{ padding: 8 }}>
              {users.map((u) => (
                <div key={u._id} className="list-item row between" style={{ padding: "10px 12px" }}>
                  <div className="row">
                    <Avatar name={u.name} />
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{u.name}</div>
                      <div className="mono">{u.role}{u.department ? ` · ${u.department}` : ""}</div>
                    </div>
                  </div>
                  <button className="btn sm" onClick={() => selectUser(u)}>Enter</button>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="card">
            <div className="field">
              <label className="mono">Name</label>
              <input className="input" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="field">
              <label className="mono">Password</label>
              <input className="input" type="password" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="field">
              <label className="mono">Department (optional)</label>
              <input className="input" value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })} />
            </div>
            {err && <p style={{ color: "#c00", fontSize: 13 }}>{err}</p>}
            <button className="btn" onClick={handleCreate}>Create & enter</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Layout({ children }) {
  const { user, selectUser, loading } = useUser();

  if (loading) return <div className="center-screen muted">Loading…</div>;
  if (!user) return <Gate />;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="dot" /> <span>iKazi</span></div>
        <nav className="nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}
              className={({ isActive }) => (isActive ? "active" : "")}>
              <Icon d={l.icon} /> <span className="label">{l.label}</span>
            </NavLink>
          ))}
          {user.role === "admin" && (
            <NavLink to="/admin" className={({ isActive }) => (isActive ? "active" : "")}>
              <Icon d={I.shield} /> <span className="label">Admin Panel</span>
            </NavLink>
          )}
        </nav>

        <div className="sidebar-foot">
          <div className="user-pill">
            <Avatar name={user.name} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{user.name}</div>
              <div className="mono">{user.role}</div>
            </div>
          </div>
          <button className="btn ghost sm" style={{ marginTop: 10, width: "100%" }}
            onClick={() => selectUser(null)}>
            Switch user
          </button>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <div className="mono">iKazi</div>
          <div className="row" style={{ gap: 16 }}>
            <NotificationBell />
            <Avatar name={user.name} size="sm" />
          </div>
        </div>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
