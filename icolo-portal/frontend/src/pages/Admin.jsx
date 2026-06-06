import { useEffect, useState } from "react";
import api from "../api.js";
import { useUser } from "../context/UserContext.jsx";
import Stars from "../components/Stars.jsx";

export default function Admin() {
  const { user, loadUsers } = useUser();
  const [users, setUsers] = useState([]);
  const [ideas, setIdeas] = useState([]);
  const [fields, setFields] = useState([]);
  const [newField, setNewField] = useState("");
  const [addingField, setAddingField] = useState(false);

  async function load() {
    const [u, i, f] = await Promise.all([
      api.get("/users"),
      api.get("/ideas"),
      api.get("/fields"),
    ]);
    setUsers(u.data);
    setIdeas(i.data);
    setFields(f.data);
  }

  useEffect(() => { load(); }, []);

  if (user.role !== "admin") {
    return (
      <div className="page-head">
        <h1>Admin Panel</h1>
        <p>You need an admin account to view this.</p>
      </div>
    );
  }

  async function setRole(id, role) {
    await api.patch(`/users/${id}/role`, { role });
    await load();
    await loadUsers();
  }

  async function setStatus(id, status) {
    await api.patch(`/ideas/${id}/status`, { status });
    load();
  }

  async function award(id, stars) {
    await api.patch(`/ideas/${id}/admin-stars`, { stars });
    load();
  }

  async function addField() {
    if (!newField.trim()) return;
    setAddingField(true);
    try {
      await api.post("/fields", { name: newField.trim() });
      setNewField("");
      load();
    } catch (e) {
      alert(e?.response?.data?.error || "Could not add field");
    } finally {
      setAddingField(false);
    }
  }

  async function removeField(id) {
    await api.delete(`/fields/${id}`);
    load();
  }

  return (
    <>
      <div className="page-head">
        <h1>Admin Panel</h1>
        <p>Manage people, innovation fields, and review submissions.</p>
      </div>

      {/* ---- People ---- */}
      <h3 style={{ marginBottom: 14 }}>People</h3>
      <div className="card" style={{ marginBottom: 32 }}>
        {users.map((u) => (
          <div key={u._id} className="list-item row between">
            <div>
              <div style={{ fontSize: 15 }}>{u.name}</div>
              <div className="mono">
                {u.role}{u.department ? ` · ${u.department}` : ""}
              </div>
            </div>
            {u.role === "admin" ? (
              <button className="btn ghost sm" onClick={() => setRole(u._id, "member")}>
                Make member
              </button>
            ) : (
              <button className="btn sm" onClick={() => setRole(u._id, "admin")}>
                Make admin
              </button>
            )}
          </div>
        ))}
        {users.length === 0 && <p className="empty">No users.</p>}
      </div>

      {/* ---- Innovation Fields ---- */}
      <h3 style={{ marginBottom: 14 }}>Innovation Fields</h3>
      <p style={{ fontSize: 13.5, color: "var(--muted)", marginBottom: 14 }}>
        These appear as the field dropdown when users submit innovations.
      </p>
      <div className="card" style={{ marginBottom: 32 }}>
        <div className="row" style={{ marginBottom: fields.length > 0 ? 16 : 0 }}>
          <input
            className="input"
            placeholder="New field (e.g. Sustainability, Health, Technology…)"
            value={newField}
            onChange={(e) => setNewField(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addField()}
          />
          <button className="btn" onClick={addField} disabled={addingField || !newField.trim()}>
            Add
          </button>
        </div>
        {fields.map((f) => (
          <div key={f._id} className="list-item row between">
            <span style={{ fontSize: 14 }}>{f.name}</span>
            <button className="btn ghost sm" onClick={() => removeField(f._id)}>
              Remove
            </button>
          </div>
        ))}
        {fields.length === 0 && (
          <p className="mono" style={{ marginTop: 4 }}>No fields yet — add some above.</p>
        )}
      </div>

      {/* ---- Innovations review ---- */}
      <h3 style={{ marginBottom: 14 }}>Innovations Review</h3>
      <div className="card">
        {ideas.map((idea) => (
          <div key={idea._id} className="list-item">
            <div className="row between" style={{ flexWrap: "wrap", gap: 8 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 600 }}>{idea.title}</div>
                <div className="mono" style={{ marginTop: 3 }}>
                  {idea.submittedBy?.name || "—"}
                  {idea.category ? ` · ${idea.category}` : ""}
                </div>
              </div>
              <span className="badge">{idea.status.replace("_", " ")}</span>
            </div>

            {/* Description preview */}
            {idea.description && (
              <p style={{ fontSize: 13.5, color: "var(--muted)", margin: "8px 0 0", lineHeight: 1.6 }}>
                {idea.description.slice(0, 180)}{idea.description.length > 180 ? "…" : ""}
              </p>
            )}

            {/* Attachments */}
            <div className="row" style={{ gap: 8, marginTop: 8, flexWrap: "wrap" }}>
              {idea.imageUrl && <span className="badge solid">Image</span>}
              {idea.presentationUrl && (
                <a
                  href={idea.presentationUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={idea.presentationName}
                  className="badge solid"
                  style={{ textDecoration: "none" }}
                >
                  Presentation
                </a>
              )}
            </div>

            <div className="row between wrap" style={{ marginTop: 14, gap: 12 }}>
              <div className="row">
                <span className="mono">Admin rank</span>
                <Stars value={idea.adminStars} onRate={(v) => award(idea._id, v)} />
              </div>
              <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
                <button
                  className="btn ghost sm"
                  onClick={() => setStatus(idea._id, "under_review")}
                >
                  Under review
                </button>
                <button
                  className="btn sm"
                  onClick={() => setStatus(idea._id, "approved")}
                >
                  Approve
                </button>
                <button
                  className="btn ghost sm"
                  onClick={() => setStatus(idea._id, "rejected")}
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        ))}
        {ideas.length === 0 && <p className="empty">No innovations to review.</p>}
      </div>
    </>
  );
}
