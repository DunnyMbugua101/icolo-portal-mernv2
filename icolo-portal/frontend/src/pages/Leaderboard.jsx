import { useEffect, useState } from "react";
import api from "../api.js";
import Stars from "../components/Stars.jsx";

const RANK_LABEL = ["1st", "2nd", "3rd"];

export default function Leaderboard() {
  const year = new Date().getFullYear();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/ideas/leaderboard?year=${year}`)
      .then(({ data }) => setEntries(data))
      .finally(() => setLoading(false));
  }, [year]);

  if (loading) return <div className="center-screen muted">Loading…</div>;

  return (
    <>
      <div className="page-head">
        <h1>Leaderboard</h1>
        <p>
          Top innovators ranked by admin star awards in {year}. Admin rank
          reflects the official quality score given to each submission.
        </p>
      </div>

      {entries.length === 0 && (
        <p className="empty">
          No ranked innovations yet this year. Admins award stars to kick off
          the board.
        </p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {entries.map((e, i) => (
          <div
            className="card"
            key={e.user._id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "18px 22px",
              borderLeft: i === 0 ? "4px solid var(--ink)" : undefined,
            }}
          >
            {/* Rank */}
            <div
              style={{
                fontFamily: "Fraunces",
                fontSize: i < 3 ? 20 : 15,
                fontWeight: 600,
                color: i === 0 ? "var(--ink)" : "var(--muted)",
                width: 44,
                textAlign: "center",
                flexShrink: 0,
              }}
            >
              {i < 3 ? RANK_LABEL[i] : `#${i + 1}`}
            </div>

            {/* Name & dept */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{e.user.name}</div>
              <div className="mono">{e.user.department || "No department"}</div>
            </div>

            {/* Stats */}
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <div className="row" style={{ justifyContent: "flex-end", gap: 8, marginBottom: 4 }}>
                <Stars value={Math.min(5, Math.round(e.adminStars / Math.max(e.count, 1)))} readonly />
                <span
                  style={{
                    fontFamily: "Fraunces",
                    fontSize: 22,
                    fontWeight: 600,
                    lineHeight: 1,
                  }}
                >
                  {e.adminStars}
                </span>
              </div>
              <div className="mono">
                admin star{e.adminStars !== 1 ? "s" : ""} ·{" "}
                {e.count} innovation{e.count !== 1 ? "s" : ""}
              </div>
              {e.ratingCount > 0 && (
                <div className="mono" style={{ marginTop: 2 }}>
                  {e.avgCommunity} community avg
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
