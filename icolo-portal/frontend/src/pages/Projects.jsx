import { useEffect, useState } from "react";
import api from "../api.js";
import { useUser } from "../context/UserContext.jsx";

export default function Projects() {
  const { user } = useUser();
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({ title: "", description: "" });
  const [joining, setJoining] = useState(null); // project id we're composing a join note for
  const [joinMsg, setJoinMsg] = useState("");

  async function load() {
    const { data } = await api.get("/projects");
    setProjects(data);
  }
  useEffect(() => { load(); }, []);

  async function create() {
    if (!form.title) return;
    await api.post("/projects", form);
    setForm({ title: "", description: "" });
    load();
  }

  async function submitJoin(id) {
    try {
      await api.post(`/projects/${id}/join`, { message: joinMsg });
      setJoining(null);
      setJoinMsg("");
      load();
    } catch (e) {
      alert(e?.response?.data?.error || "Could not request to join");
    }
  }

  async function decide(projectId, requestId, decision) {
    await api.patch(`/projects/${projectId}/requests/${requestId}`, { decision });
    load();
  }

  const isParticipant = (p) =>
    p.owner?._id === user._id || p.participants?.some((x) => x._id === user._id);
  const pendingMine = (p) =>
    p.joinRequests?.some((r) => r.user?._id === user._id && r.status === "pending");

  return (
    <>
      <div className="page-head">
        <h1>Projects</h1>
        <p>Start a project, then approve teammates who ask to join.</p>
      </div>

      <div className="card" style={{ marginBottom: 28 }}>
        <h3 style={{ marginBottom: 12 }}>Start a project</h3>
        <div className="field">
          <input className="input" placeholder="Project title"
            value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="row">
          <input className="input" placeholder="What's it about?"
            value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button className="btn" onClick={create}>Create</button>
        </div>
      </div>

      <div className="grid">
        {projects.map((p) => {
          const owner = p.owner?._id === user._id;
          return (
            <div className="card" key={p._id}>
              <div className="row between">
                <h3>{p.title}</h3>
                <span className="badge">{p.status.replace("_", " ")}</span>
              </div>
              <p className="desc">{p.description}</p>

              <div className="row wrap" style={{ gap: 6, marginBottom: 10 }}>
                <span className="mono">Team:</span>
                {p.participants?.map((m) => (
                  <span key={m._id} className="badge">
                    {m.name}{m._id === p.owner?._id ? " · owner" : ""}
                  </span>
                ))}
              </div>

              {/* Join controls */}
              {!isParticipant(p) && (
                pendingMine(p) ? (
                  <span className="mono">Request pending…</span>
                ) : joining === p._id ? (
                  <div style={{ marginTop: 4 }}>
                    <textarea
                      className="textarea"
                      style={{ minHeight: 64 }}
                      placeholder="Add a note for the owner (optional)…"
                      value={joinMsg}
                      onChange={(e) => setJoinMsg(e.target.value)}
                      autoFocus
                    />
                    <div className="row" style={{ marginTop: 8 }}>
                      <button className="btn sm" onClick={() => submitJoin(p._id)}>Send request</button>
                      <button className="btn ghost sm" onClick={() => { setJoining(null); setJoinMsg(""); }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button className="btn sm" onClick={() => { setJoining(p._id); setJoinMsg(""); }}>
                    Request to join
                  </button>
                )
              )}

              {/* Owner: review requests */}
              {owner && p.joinRequests?.filter((r) => r.status === "pending").length > 0 && (
                <>
                  <div className="divider" />
                  <div className="mono" style={{ marginBottom: 8 }}>Join requests</div>
                  {p.joinRequests.filter((r) => r.status === "pending").map((r) => (
                    <div key={r._id} className="row between" style={{ marginBottom: 8 }}>
                      <div>
                        <div style={{ fontSize: 14 }}>{r.user?.name}</div>
                        {r.message && <div className="muted" style={{ fontSize: 13 }}>{r.message}</div>}
                      </div>
                      <div className="row">
                        <button className="btn sm" onClick={() => decide(p._id, r._id, "approved")}>Approve</button>
                        <button className="btn ghost sm" onClick={() => decide(p._id, r._id, "rejected")}>Reject</button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          );
        })}
        {projects.length === 0 && <p className="empty">No projects yet.</p>}
      </div>
    </>
  );
}
