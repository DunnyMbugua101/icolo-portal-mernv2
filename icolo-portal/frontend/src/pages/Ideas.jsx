import { useEffect, useRef, useState } from "react";
import api from "../api.js";
import { useUser } from "../context/UserContext.jsx";
import Stars from "../components/Stars.jsx";
import Thread from "../components/Thread.jsx";

export default function Innovations() {
  const { user } = useUser();
  const [ideas, setIdeas] = useState([]);
  const [fields, setFields] = useState([]);

  // Submit form
  const [formTab, setFormTab] = useState("details");
  const [form, setForm] = useState({ title: "", description: "", category: "" });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Detail modal
  const [selected, setSelected] = useState(null);
  const [modalTab, setModalTab] = useState("overview");
  const [thread, setThread] = useState({ unlocked: false, messages: [] });
  const [uploading, setUploading] = useState(false);

  const presInputRef = useRef(null);
  const imgModalInputRef = useRef(null);

  async function load() {
    const [{ data: i }, { data: f }] = await Promise.all([
      api.get("/ideas"),
      api.get("/fields"),
    ]);
    setIdeas(i);
    setFields(f);
  }

  useEffect(() => { load(); }, []);

  async function reloadIdea(id) {
    const { data } = await api.get(`/ideas/${id}`);
    setIdeas((prev) => prev.map((x) => (x._id === id ? data : x)));
    setSelected(data);
  }

  async function openModal(idea) {
    setSelected(idea);
    setModalTab("overview");
    setThread({ unlocked: false, messages: [] });
  }

  async function submit() {
    if (!form.title.trim()) return;
    setSubmitting(true);
    try {
      const { data: created } = await api.post("/ideas", form);
      if (imageFile) {
        const fd = new FormData();
        fd.append("image", imageFile);
        await api.post(`/ideas/${created._id}/image`, fd);
      }
      setForm({ title: "", description: "", category: "" });
      setImageFile(null);
      setImagePreview(null);
      setFormTab("details");
      load();
    } finally {
      setSubmitting(false);
    }
  }

  async function rate(id, value) {
    await api.post(`/ideas/${id}/rate`, { value });
    if (selected?._id === id) await reloadIdea(id);
    else load();
  }

  async function remove(id) {
    if (!window.confirm("Delete this innovation?")) return;
    await api.delete(`/ideas/${id}`);
    if (selected?._id === id) setSelected(null);
    load();
  }

  async function loadThread(id) {
    const { data } = await api.get(`/ideas/${id}/messages`);
    setThread(data);
  }

  async function sendMsg(id, text) {
    await api.post(`/ideas/${id}/messages`, { text });
    await loadThread(id);
  }

  async function uploadImage(id, file) {
    const fd = new FormData();
    fd.append("image", file);
    setUploading(true);
    try {
      await api.post(`/ideas/${id}/image`, fd);
      await reloadIdea(id);
    } finally {
      setUploading(false);
    }
  }

  async function uploadPresentation(id, file) {
    const fd = new FormData();
    fd.append("presentation", file);
    setUploading(true);
    try {
      await api.post(`/ideas/${id}/presentation`, fd);
      await reloadIdea(id);
    } finally {
      setUploading(false);
    }
  }

  async function setStatus(id, status) {
    await api.patch(`/ideas/${id}/status`, { status });
    await reloadIdea(id);
  }

  async function awardStars(id, stars) {
    await api.patch(`/ideas/${id}/admin-stars`, { stars });
    await reloadIdea(id);
  }

  function myRating(idea) {
    const r = idea.ratings?.find(
      (x) => x.user?._id === user._id || x.user === user._id
    );
    return r?.value || 0;
  }

  function canChat(idea) {
    return user.role === "admin" || idea.submittedBy?._id === user._id;
  }

  function handleImagePick(e) {
    const f = e.target.files[0];
    if (!f) return;
    setImageFile(f);
    setImagePreview(URL.createObjectURL(f));
  }

  const statusColor = { new: "", under_review: "#d97706", approved: "#16a34a", rejected: "#dc2626" };

  return (
    <>
      <div className="page-head">
        <h1>Innovations</h1>
        <p>Submit innovations, rate them, and track their journey to approval.</p>
      </div>

      {/* ---- Submit form ---- */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div className="tabs-bar" style={{ marginBottom: 16 }}>
          <button
            className={`tab-btn${formTab === "details" ? " active" : ""}`}
            onClick={() => setFormTab("details")}
          >
            Details
          </button>
          <button
            className={`tab-btn${formTab === "media" ? " active" : ""}`}
            onClick={() => setFormTab("media")}
          >
            Media
          </button>
        </div>

        {formTab === "details" && (
          <>
            <div className="field">
              <input
                className="input"
                placeholder="Innovation title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="field">
              <textarea
                className="textarea"
                placeholder="Describe the innovation in detail…"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="field">
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="">Select field…</option>
                {fields.map((f) => (
                  <option key={f._id} value={f.name}>{f.name}</option>
                ))}
              </select>
              {fields.length === 0 && (
                <div className="mono" style={{ marginTop: 6 }}>
                  No fields yet — ask an admin to add fields in the Admin Panel.
                </div>
              )}
            </div>
          </>
        )}

        {formTab === "media" && (
          <div>
            <div className="mono" style={{ marginBottom: 10 }}>Cover image (optional)</div>
            {imagePreview && (
              <img src={imagePreview} alt="preview" className="img-preview" />
            )}
            <label className="upload-label" style={{ marginTop: imagePreview ? 10 : 0 }}>
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleImagePick}
              />
              {imageFile ? `Selected: ${imageFile.name}` : "Choose cover image…"}
            </label>
            <div className="divider" />
            <div className="mono" style={{ marginBottom: 6 }}>Presentation (PowerPoint)</div>
            <p style={{ fontSize: 13.5, color: "var(--muted)", margin: "0 0 4px" }}>
              Submit first, then open your innovation and upload a presentation from the Media tab.
            </p>
          </div>
        )}

        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn" onClick={submit} disabled={submitting || !form.title.trim()}>
            {submitting ? "Submitting…" : "Submit innovation"}
          </button>
        </div>
      </div>

      {/* ---- Cards grid ---- */}
      <div className="grid grid-2">
        {ideas.map((idea) => (
          <div className="card" key={idea._id}>
            {idea.imageUrl && (
              <img src={idea.imageUrl} alt={idea.title} className="card-image" />
            )}
            <div
              className="row between"
              style={{ marginTop: idea.imageUrl ? 12 : 0 }}
            >
              <h3 style={{ fontSize: 16 }}>{idea.title}</h3>
              <span
                className="badge"
                style={{ color: statusColor[idea.status] || undefined }}
              >
                {idea.status.replace("_", " ")}
              </span>
            </div>
            {idea.category && (
              <span className="badge" style={{ marginTop: 6, display: "inline-block" }}>
                {idea.category}
              </span>
            )}
            <p className="desc">
              {idea.description?.slice(0, 110)}
              {idea.description?.length > 110 ? "…" : ""}
            </p>

            <div className="row between wrap" style={{ gap: 14 }}>
              <div>
                <div className="mono">Community</div>
                <Stars value={myRating(idea)} onRate={(v) => rate(idea._id, v)} />
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="mono">
                  Avg {idea.avgRating} · {idea.ratings?.length || 0} votes
                </div>
                {idea.adminStars > 0 && (
                  <div className="row" style={{ justifyContent: "flex-end", marginTop: 4 }}>
                    <span className="mono">Admin rank</span>
                    <Stars value={idea.adminStars} readonly />
                  </div>
                )}
              </div>
            </div>

            <div className="divider" />
            <div className="row between">
              <span className="mono">{idea.submittedBy?.name || "—"}</span>
              <div className="row">
                <button className="btn ghost sm" onClick={() => openModal(idea)}>
                  View
                </button>
                {(idea.submittedBy?._id === user._id || user.role === "admin") && (
                  <button className="btn ghost sm" onClick={() => remove(idea._id)}>
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        {ideas.length === 0 && (
          <p className="empty">No innovations yet — be the first to submit one.</p>
        )}
      </div>

      {/* ---- Detail modal ---- */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            {/* Modal header */}
            <div className="modal-head">
              <div style={{ minWidth: 0 }}>
                <h2 style={{ fontSize: 22 }}>{selected.title}</h2>
                <div className="row" style={{ gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                  <span
                    className="badge"
                    style={{ color: statusColor[selected.status] || undefined }}
                  >
                    {selected.status.replace("_", " ")}
                  </span>
                  {selected.category && (
                    <span className="badge">{selected.category}</span>
                  )}
                  {selected.presentationUrl && (
                    <span className="badge solid">Presentation attached</span>
                  )}
                </div>
              </div>
              <button
                className="btn ghost sm"
                style={{ flexShrink: 0 }}
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>

            {/* Modal tabs */}
            <div className="tabs-bar">
              {["overview", "ratings", "media"].map((t) => (
                <button
                  key={t}
                  className={`tab-btn${modalTab === t ? " active" : ""}`}
                  onClick={() => setModalTab(t)}
                  style={{ textTransform: "capitalize" }}
                >
                  {t}
                </button>
              ))}
              {canChat(selected) && (
                <button
                  className={`tab-btn${modalTab === "discuss" ? " active" : ""}`}
                  onClick={() => {
                    setModalTab("discuss");
                    loadThread(selected._id);
                  }}
                >
                  Discuss
                </button>
              )}
              {user.role === "admin" && (
                <button
                  className={`tab-btn${modalTab === "admin" ? " active" : ""}`}
                  onClick={() => setModalTab("admin")}
                >
                  Admin
                </button>
              )}
            </div>

            {/* Modal body */}
            <div className="modal-body">
              {/* ---- Overview ---- */}
              {modalTab === "overview" && (
                <div>
                  {selected.imageUrl && (
                    <img
                      src={selected.imageUrl}
                      alt=""
                      className="img-preview"
                      style={{ marginBottom: 16 }}
                    />
                  )}
                  <p
                    style={{
                      fontSize: 14.5,
                      color: "var(--ink-2)",
                      lineHeight: 1.75,
                      marginBottom: 20,
                    }}
                  >
                    {selected.description || "No description provided."}
                  </p>
                  <div className="divider" />
                  <div className="row between" style={{ flexWrap: "wrap", gap: 8 }}>
                    <div>
                      <div className="mono">Submitted by</div>
                      <div style={{ fontWeight: 600, marginTop: 3 }}>
                        {selected.submittedBy?.name || "—"}
                      </div>
                      <div className="mono">{selected.submittedBy?.department || ""}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="mono">Submitted</div>
                      <div style={{ marginTop: 3, fontSize: 14 }}>
                        {new Date(selected.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ---- Ratings ---- */}
              {modalTab === "ratings" && (
                <div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1px 1fr",
                      gap: 24,
                      marginBottom: 24,
                    }}
                  >
                    {/* Community rating */}
                    <div>
                      <h3 style={{ marginBottom: 14, fontSize: 16 }}>Community Rating</h3>
                      <div className="mono" style={{ marginBottom: 6 }}>Your rating</div>
                      <Stars
                        value={myRating(selected)}
                        onRate={(v) => rate(selected._id, v)}
                      />
                      <div
                        style={{
                          marginTop: 16,
                          fontFamily: "Fraunces",
                          fontSize: 36,
                          fontWeight: 600,
                          lineHeight: 1,
                        }}
                      >
                        {selected.avgRating}
                      </div>
                      <div className="mono" style={{ marginTop: 4 }}>
                        average · {selected.ratings?.length || 0} voter
                        {selected.ratings?.length !== 1 ? "s" : ""}
                      </div>
                    </div>

                    {/* Divider */}
                    <div style={{ background: "var(--line)" }} />

                    {/* Admin rank */}
                    <div>
                      <h3 style={{ marginBottom: 14, fontSize: 16 }}>Admin Rank</h3>
                      <Stars
                        value={selected.adminStars}
                        readonly={user.role !== "admin"}
                        onRate={
                          user.role === "admin"
                            ? (v) => awardStars(selected._id, v)
                            : undefined
                        }
                      />
                      <div
                        style={{
                          marginTop: 16,
                          fontFamily: "Fraunces",
                          fontSize: 36,
                          fontWeight: 600,
                          lineHeight: 1,
                        }}
                      >
                        {selected.adminStars}
                      </div>
                      <div className="mono" style={{ marginTop: 4 }}>
                        {selected.adminStars > 0
                          ? `out of 5 · admin ranked`
                          : "not yet ranked"}
                      </div>
                      {user.role === "admin" && (
                        <div className="mono" style={{ marginTop: 10 }}>
                          Click stars above to set rank
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ---- Media ---- */}
              {modalTab === "media" && (
                <div>
                  <h3 style={{ marginBottom: 12, fontSize: 16 }}>Cover Image</h3>
                  {selected.imageUrl ? (
                    <img
                      src={selected.imageUrl}
                      alt=""
                      className="img-preview"
                      style={{ marginBottom: 12 }}
                    />
                  ) : (
                    <p className="mono" style={{ marginBottom: 12 }}>No cover image uploaded.</p>
                  )}
                  {(selected.submittedBy?._id === user._id || user.role === "admin") && (
                    <label className="upload-label">
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: "none" }}
                        ref={imgModalInputRef}
                        onChange={(e) =>
                          e.target.files[0] && uploadImage(selected._id, e.target.files[0])
                        }
                      />
                      {uploading ? "Uploading…" : selected.imageUrl ? "Replace image…" : "Upload image…"}
                    </label>
                  )}

                  <div className="divider" />

                  <h3 style={{ marginBottom: 12, fontSize: 16 }}>Presentation</h3>
                  {selected.presentationUrl ? (
                    <div
                      className="card"
                      style={{
                        padding: "14px 16px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        marginBottom: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>
                          {selected.presentationName || "Presentation"}
                        </div>
                        <div className="mono">Attached file</div>
                      </div>
                      <a
                        href={selected.presentationUrl}
                        target="_blank"
                        rel="noreferrer"
                        download={selected.presentationName}
                        className="btn sm"
                      >
                        Download
                      </a>
                    </div>
                  ) : (
                    <p className="mono" style={{ marginBottom: 12 }}>
                      No presentation uploaded yet.
                    </p>
                  )}
                  {(selected.submittedBy?._id === user._id || user.role === "admin") && (
                    <label className="upload-label">
                      <input
                        type="file"
                        accept=".ppt,.pptx,.pdf,.key"
                        style={{ display: "none" }}
                        ref={presInputRef}
                        onChange={(e) =>
                          e.target.files[0] &&
                          uploadPresentation(selected._id, e.target.files[0])
                        }
                      />
                      {uploading
                        ? "Uploading…"
                        : selected.presentationUrl
                        ? "Replace presentation…"
                        : "Upload presentation (.pptx / .pdf / .key)…"}
                    </label>
                  )}
                  <div className="mono" style={{ marginTop: 10 }}>
                    Max 50 MB · .pptx · .ppt · .pdf · .key
                  </div>
                </div>
              )}

              {/* ---- Discuss ---- */}
              {modalTab === "discuss" && (
                thread.unlocked ? (
                  <Thread
                    messages={thread.messages}
                    onSend={(t) => sendMsg(selected._id, t)}
                    placeholder={
                      user.role === "admin"
                        ? "Message the submitter…"
                        : "Message the admin…"
                    }
                  />
                ) : (
                  <div className="locked-note">
                    This private discussion unlocks once an admin moves the innovation past
                    &quot;new&quot;.
                  </div>
                )
              )}

              {/* ---- Admin ---- */}
              {modalTab === "admin" && user.role === "admin" && (
                <div>
                  <h3 style={{ marginBottom: 14, fontSize: 16 }}>Status</h3>
                  <div className="row" style={{ marginBottom: 24, flexWrap: "wrap", gap: 8 }}>
                    <button
                      className="btn ghost sm"
                      onClick={() => setStatus(selected._id, "under_review")}
                    >
                      Under review
                    </button>
                    <button
                      className="btn sm"
                      onClick={() => setStatus(selected._id, "approved")}
                    >
                      Approve
                    </button>
                    <button
                      className="btn ghost sm"
                      onClick={() => setStatus(selected._id, "rejected")}
                    >
                      Reject
                    </button>
                    <button
                      className="btn ghost sm"
                      onClick={() => setStatus(selected._id, "new")}
                    >
                      Reset to new
                    </button>
                  </div>

                  <div className="divider" />
                  <h3 style={{ marginBottom: 12, fontSize: 16 }}>Submitter</h3>
                  <div className="card" style={{ padding: "14px 16px", marginBottom: 20 }}>
                    <div style={{ fontWeight: 600 }}>{selected.submittedBy?.name}</div>
                    <div className="mono">
                      {selected.submittedBy?.role} ·{" "}
                      {selected.submittedBy?.department || "No department"}
                    </div>
                  </div>

                  <div className="divider" />
                  <h3 style={{ marginBottom: 12, fontSize: 16 }}>
                    All Raters ({selected.ratings?.length || 0})
                  </h3>
                  {selected.ratings?.length > 0 ? (
                    <div>
                      {selected.ratings.map((r) => (
                        <div
                          key={r.user?._id}
                          className="list-item row between"
                        >
                          <span style={{ fontSize: 14 }}>{r.user?.name || "—"}</span>
                          <Stars value={r.value} readonly />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mono">No community ratings yet.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
