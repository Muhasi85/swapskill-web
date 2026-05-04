import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function Leaderboard() {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/leaderboard/").then((r) => setLeaders(r.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const medals = ["🥇","🥈","🥉"];

  return (
    <Layout>
      <div className="section-title">
        <h2>🏆 Leaderboard</h2>
        <p>Top learners ranked by enrollments and progress.</p>
      </div>

      <div className="panel-card" style={{ maxWidth: 700 }}>
        {loading ? (
          <p className="empty-hint">Loading...</p>
        ) : leaders.length === 0 ? (
          <p className="empty-hint">No data yet. Start enrolling to appear here!</p>
        ) : (
          <table className="leaderboard-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Name</th>
                <th>Enrolled Skills</th>
                <th>Avg Progress</th>
              </tr>
            </thead>
            <tbody>
              {leaders.map((l) => (
                <tr key={l.rank} className={l.rank <= 3 ? "top-row" : ""}>
                  <td>{medals[l.rank - 1] || l.rank}</td>
                  <td>
                    <div className="lb-user">
                      <div className="chat-avatar small">{l.name[0]?.toUpperCase()}</div>
                      {l.name}
                    </div>
                  </td>
                  <td>{l.enrolled}</td>
                  <td>
                    <div className="progress-wrap">
                      <div className="progress-bar-bg" style={{ width: 100 }}>
                        <div className="progress-bar-fill" style={{ width: `${l.avg_progress}%` }}></div>
                      </div>
                      <span className="progress-label">{l.avg_progress}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  );
}
