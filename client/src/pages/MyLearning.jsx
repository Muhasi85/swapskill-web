import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";
import { Link } from "react-router-dom";

export default function MyLearning() {
  const [enrollments, setEnrollments] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/my/enrollments/").then((r) => {
      setEnrollments(r.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = enrollments.filter((e) => {
    if (filter === "completed") return e.progress === 100;
    if (filter === "in-progress") return e.progress > 0 && e.progress < 100;
    if (filter === "not-started") return e.progress === 0;
    return true;
  });

  const totalProgress = enrollments.length
    ? Math.round(enrollments.reduce((a, e) => a + e.progress, 0) / enrollments.length)
    : 0;

  return (
    <Layout>
      <div className="section-title">
        <h2>My Learning</h2>
        <p>Track your enrolled skills and progress across all learning paths.</p>
      </div>

      {enrollments.length > 0 && (
        <div className="learning-summary panel-card" style={{ marginBottom: 24 }}>
          <div className="summary-stats">
            <div>
              <span className="stat-num">{enrollments.length}</span>
              <span className="stat-label">Total Enrolled</span>
            </div>
            <div>
              <span className="stat-num">{enrollments.filter((e) => e.progress === 100).length}</span>
              <span className="stat-label">Completed</span>
            </div>
            <div>
              <span className="stat-num">{totalProgress}%</span>
              <span className="stat-label">Avg Progress</span>
            </div>
          </div>
          <div className="progress-bar-bg" style={{ marginTop: 12 }}>
            <div className="progress-bar-fill" style={{ width: `${totalProgress}%`, background: "linear-gradient(90deg,#7c3aed,#10b981)" }}></div>
          </div>
          <p style={{ marginTop: 8, fontSize: "0.85rem", color: "#94a3b8" }}>Overall progress across all enrollments</p>
        </div>
      )}

      <div className="filter-tabs">
        {["all","in-progress","completed","not-started"].map((f) => (
          <button key={f} className={`filter-tab${filter === f ? " active" : ""}`} onClick={() => setFilter(f)}>
            {f.replace("-", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="empty-hint">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="panel-card empty-state" style={{ marginTop: 24 }}>
          <h3>No skills here</h3>
          <p>{filter === "all" ? "You haven't enrolled yet." : `No skills with status "${filter}".`}</p>
          <Link className="primary-btn" to="/skills" style={{ display: "inline-block", marginTop: 16 }}>Browse Skills</Link>
        </div>
      ) : (
        <div className="learning-grid">
          {filtered.map((e) => (
            <div key={e.id} className="learning-card panel-card">
              <div className="learning-card-top">
                <div>
                  <h3>{e.skill_title}</h3>
                  <p className="skill-mentor" style={{ marginTop: 4 }}>{e.skill_category} · {e.skill_level} · by {e.skill_mentor}</p>
                </div>
                <span className={`progress-pill ${e.progress === 100 ? "done" : e.progress > 0 ? "active" : "new"}`}>
                  {e.progress === 100 ? "✅ Done" : e.progress > 0 ? "In Progress" : "Not Started"}
                </span>
              </div>

              <div className="progress-wrap" style={{ marginTop: 12 }}>
                <div className="progress-bar-bg">
                  <div className="progress-bar-fill" style={{ width: `${e.progress}%` }}></div>
                </div>
                <span className="progress-label">{e.progress}%</span>
              </div>

              <div className="card-actions" style={{ marginTop: 12 }}>
                <Link to={`/lessons/${e.skill}`} className="primary-btn small-btn">Continue Learning</Link>
                <Link to={`/skills/${e.skill}`} className="ghost-btn small-btn">View Details</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
