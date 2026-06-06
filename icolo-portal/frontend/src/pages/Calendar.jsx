import { useEffect, useState } from "react";
import api from "../api.js";

export default function Calendar() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({ title: "", date: "", type: "milestone", description: "" });

  async function load() {
    const { data } = await api.get("/events");
    setEvents(data);
  }
  useEffect(() => { load(); }, []);

  async function add() {
    if (!form.title || !form.date) return;
    await api.post("/events", form);
    setForm({ title: "", date: "", type: "milestone", description: "" });
    load();
  }

  async function remove(id) {
    await api.delete(`/events/${id}`);
    load();
  }

  const fmt = (d) =>
    new Date(d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

  return (
    <>
      <div className="page-head">
        <h1>Calendar</h1>
        <p>Milestones, deadlines and meetings across the portal.</p>
      </div>

      <div className="card" style={{ marginBottom: 28 }}>
        <h3 style={{ marginBottom: 12 }}>Add an event</h3>
        <div className="field">
          <input className="input" placeholder="Title"
            value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div className="row">
          <input className="input" type="date"
            value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <select className="select" style={{ maxWidth: 180 }}
            value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="milestone">Milestone</option>
            <option value="meeting">Meeting</option>
            <option value="deadline">Deadline</option>
            <option value="other">Other</option>
          </select>
          <button className="btn" onClick={add}>Add</button>
        </div>
      </div>

      <div className="card">
        {events.length === 0 && <p className="empty">Nothing scheduled.</p>}
        {events.map((e) => (
          <div key={e._id} className="list-item row between">
            <div className="row" style={{ gap: 14 }}>
              <span className="badge">{e.type}</span>
              <div>
                <div style={{ fontSize: 15 }}>{e.title}</div>
                <div className="mono">{fmt(e.date)}{e.createdBy ? ` · ${e.createdBy.name}` : ""}</div>
              </div>
            </div>
            <button className="btn ghost sm" onClick={() => remove(e._id)}>Remove</button>
          </div>
        ))}
      </div>
    </>
  );
}
