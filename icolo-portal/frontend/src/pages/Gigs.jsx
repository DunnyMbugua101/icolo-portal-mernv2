import { useEffect, useState } from "react";
import api from "../api.js";
import { useUser } from "../context/UserContext.jsx";
import Thread from "../components/Thread.jsx";

export default function Gigs() {
  const { user } = useUser();
  const [gigs, setGigs] = useState([]);
  const [form, setForm] = useState({ title: "", description: "", skills: "" });
  const [panel, setPanel] = useState(null);   // gigId with applicants panel open
  const [chat, setChat] = useState(null);      // { gigId, applicantId }
  const [messages, setMessages] = useState([]);

  async function load() {
    const { data } = await api.get("/gigs");
    setGigs(data);
  }
  useEffect(() => { load(); }, []);

  async function post() {
    if (!form.title) return;
    await api.post("/gigs", form);
    setForm({ title: "", description: "", skills: "" });
    load();
  }

  async function apply(id) {
    await api.post(`/gigs/${id}/apply`);
    load();
  }

  async function loadChat(gigId, applicantId) {
    const { data } = await api.get(`/gigs/${gigId}/messages`, { params: { applicant: applicantId } });
    setMessages(data);
  }

  async function openChat(gigId, applicantId) {
    setChat({ gigId, applicantId });
    await loadChat(gigId, applicantId);
  }

  async function toggleChat(gigId, applicantId) {
    if (chat && chat.gigId === gigId && chat.applicantId === applicantId) {
      setChat(null);
      return;
    }
    await openChat(gigId, applicantId);
  }

  async function sendMsg(text) {
    await api.post(`/gigs/${chat.gigId}/messages`, { applicant: chat.applicantId, text });
    await loadChat(chat.gigId, chat.applicantId);
  }

  async function pick(gigId, applicantId) {
    await api.post(`/gigs/${gigId}/pick`, { applicantId });
    setChat(null);
    load();
  }

  const applied = (g) => g.applicants?.some((a) => a._id === user._id);
  const owner = (g) => g.postedBy?._id === user._id;

  return (
    <>
      <div className="page-head">
        <h1>Gig Center</h1>
        <p>Post internal gigs. Owners can message each applicant privately and pick one.</p>
      </div>

      <div className="card" style={{ marginBottom: 28 }}>
        <h3 style={{ marginBottom: 12 }}>Post a gig</h3>
        <div className="field">
          <input className="input" placeholder="Gig title"
            value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="field">
          <textarea className="textarea" placeholder="What needs doing?"
            value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div className="row">
          <input className="input" placeholder="Skills (comma separated)"
            value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
          <button className="btn" onClick={post}>Post</button>
        </div>
      </div>

      <div className="grid grid-2">
        {gigs.map((g) => (
          <div className="card" key={g._id}>
            <div className="row between">
              <h3>{g.title}</h3>
              <span className={`badge ${g.status === "open" ? "" : "solid"}`}>{g.status}</span>
            </div>
            <p className="desc">{g.description}</p>
            <div className="row wrap" style={{ gap: 6, marginBottom: 12 }}>
              {g.skills?.map((s) => <span key={s} className="badge">{s}</span>)}
            </div>

            {g.selectedApplicant && (
              <p className="mono" style={{ marginBottom: 10 }}>
                Picked: {g.selectedApplicant.name}
              </p>
            )}

            <div className="row between">
              <span className="mono">{g.postedBy?.name} · {g.applicants?.length || 0} applied</span>
              {owner(g) ? (
                <button className="btn sm" onClick={() => setPanel(panel === g._id ? null : g._id)}>
                  {panel === g._id ? "Hide applicants" : "Applicants"}
                </button>
              ) : (
                <button className="btn sm" disabled={applied(g) || g.status !== "open"} onClick={() => apply(g._id)}>
                  {applied(g) ? "Applied" : g.status !== "open" ? "Closed" : "Apply"}
                </button>
              )}
            </div>

            {/* Owner: applicant list + per-applicant chat + pick */}
            {owner(g) && panel === g._id && (
              <>
                <div className="divider" />
                {(!g.applicants || g.applicants.length === 0) && (
                  <p className="empty">No applicants yet.</p>
                )}
                {g.applicants?.map((a) => (
                  <div key={a._id}>
                    <div className="applicant-row">
                      <div>
                        <div style={{ fontSize: 14 }}>{a.name}</div>
                        <div className="mono">{a.department || "—"}</div>
                      </div>
                      <div className="row">
                        <button className="btn ghost sm"
                          onClick={() => toggleChat(g._id, a._id)}>
                          {chat && chat.gigId === g._id && chat.applicantId === a._id ? "Hide" : "Chat"}
                        </button>
                        <button className="btn sm" onClick={() => pick(g._id, a._id)}>
                          Pick
                        </button>
                      </div>
                    </div>
                    {chat && chat.gigId === g._id && chat.applicantId === a._id && (
                      <Thread messages={messages} onSend={sendMsg}
                        placeholder={`Message ${a.name}…`} />
                    )}
                  </div>
                ))}
              </>
            )}

            {/* Applicant: own private chat with the owner */}
            {!owner(g) && applied(g) && (
              <>
                <div className="divider" />
                <button className="btn ghost sm"
                  onClick={() => toggleChat(g._id, user._id)}>
                  {chat && chat.gigId === g._id && chat.applicantId === user._id
                    ? "Hide chat with owner" : "Chat with owner"}
                </button>
                {chat && chat.gigId === g._id && chat.applicantId === user._id && (
                  <Thread messages={messages} onSend={sendMsg} placeholder="Message the owner…" />
                )}
              </>
            )}
          </div>
        ))}
        {gigs.length === 0 && <p className="empty">No gigs posted yet.</p>}
      </div>
    </>
  );
}
