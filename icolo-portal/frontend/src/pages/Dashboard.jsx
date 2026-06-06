import { useEffect, useState } from "react";
import api from "../api.js";
import { useUser } from "../context/UserContext.jsx";
import Stars from "../components/Stars.jsx";

export default function Dashboard() {
  const { user } = useUser();
  const [data, setData] = useState({ ideas: [], gigs: [], users: [] });

  useEffect(() => {
    (async () => {
      const [ideas, gigs, users] = await Promise.all([
        api.get("/ideas"),
        api.get("/gigs"),
        api.get("/users"),
      ]);
      setData({
        ideas: ideas.data,
        gigs: gigs.data,
        users: users.data,
      });
    })();
  }, []);

  const stats = [
    { n: data.ideas.length, l: "Innovations" },
    { n: data.gigs.filter((g) => g.status === "open").length, l: "Open gigs" },
    { n: data.users.length, l: "People" },
  ];

  return (
    <>
      <div className="page-head">
        <h1>Good day, {user.name.split(" ")[0]}.</h1>
        <p>Here's what's moving across iKazi right now.</p>
      </div>

      <div className="grid grid-3" style={{ gridTemplateColumns: "repeat(3,1fr)", marginBottom: 32 }}>
        {stats.map((s) => (
          <div className="stat" key={s.l}>
            <div className="n">{s.n}</div>
            <div className="l">{s.l}</div>
          </div>
        ))}
      </div>

      <h3 style={{ marginBottom: 14 }}>Top innovations</h3>
      <div className="grid grid-2">
        {data.ideas.slice(0, 4).map((idea) => (
          <div className="card" key={idea._id}>
            {idea.imageUrl && (
              <img src={idea.imageUrl} alt="" className="card-image" style={{ marginBottom: 10 }} />
            )}
            <div className="row between">
              <h3 style={{ fontSize: 16 }}>{idea.title}</h3>
              {idea.category && <span className="badge">{idea.category}</span>}
            </div>
            <p className="desc">{idea.description?.slice(0, 100)}{idea.description?.length > 100 ? "…" : ""}</p>
            <div className="row between">
              <span className="mono">{idea.submittedBy?.name || "—"}</span>
              <Stars value={idea.adminStars || idea.avgRating} readonly />
            </div>
          </div>
        ))}
        {data.ideas.length === 0 && <p className="empty">No innovations yet.</p>}
      </div>
    </>
  );
}
