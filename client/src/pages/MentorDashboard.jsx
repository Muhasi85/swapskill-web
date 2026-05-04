import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";
import { Link, Navigate } from "react-router-dom";

export default function MentorDashboard() {
  const [summary, setSummary] = useState({
    skills: 0,
    lessons: 0,
    enrollments: 0,
    reviews: 0,
    average_rating: 0,
  });
  const [skills, setSkills] = useState([]);
  const [msg, setMsg] = useState("");
  const [deleting, setDeleting] = useState(null);

  const role = localStorage.getItem("userRole");

  if (role !== "mentor") {
    return <Navigate to="/dashboard" replace />;
  }

  const flash = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(""), 3500);
  };

  const load = () => {
    api
      .get("/mentor/summary/")
      .then((r) => setSummary(r.data))
      .catch(() => {});

    api
      .get("/mentor/skills/")
      .then((r) => setSkills(r.data))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (skill) => {
    if (
      !window.confirm(
        `Delete "${skill.title}"? This will also remove all its lessons and enrollments.`
      )
    ) {
      return;
    }

    setDeleting(skill.id);

    try {
      await api.delete(`/skills/${skill.id}/`);
      flash(`🗑️ "${skill.title}" deleted successfully.`);
      load();
    } catch (e) {
      flash(
        "❌ " +
          (e.response?.data?.error ||
            "Delete failed. Make sure you are the skill owner.")
      );
    } finally {
      setDeleting(null);
    }
  };

  return (
    <Layout>
      <div className="section-title">
        <h2>🎓 Mentor Dashboard</h2>
        <p>Manage your skills, track learner progress, and monitor engagement.</p>
      </div>

      <div className="grid four">
        {[
          {
            title: "My Skills",
            value: summary.skills,
            hint: "Active skill listings",
            color: "#7c3aed",
          },
          {
            title: "Total Lessons",
            value: summary.lessons,
            hint: "Published lessons",
            color: "#3b82f6",
          },
          {
            title: "Learners Enrolled",
            value: summary.enrollments,
            hint: "Across all skills",
            color: "#10b981",
          },
          {
            title: "Avg Rating",
            value: summary.average_rating > 0 ? `${summary.average_rating}⭐` : "—",
            hint: `${summary.reviews} total reviews`,
            color: "#f59e0b",
          },
        ].map((s) => (
          <div
            key={s.title}
            className="stat-card"
            style={{ borderTop: `3px solid ${s.color}` }}
          >
            <p className="stat-hint">{s.title}</p>
            <p className="stat-value" style={{ color: s.color }}>
              {s.value}
            </p>
            <p className="stat-hint">{s.hint}</p>
          </div>
        ))}
      </div>

      {msg && <p className="toast-msg top-space">{msg}</p>}

      <div className="top-space">
        <div
          className="section-title"
          style={{
            marginBottom: 16,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <h3>My Skills</h3>

          <Link to="/add-skill" className="primary-btn small-btn">
            + Add New Skill
          </Link>
        </div>

        {skills.length === 0 ? (
          <div className="panel-card empty-state">
            <h3>No skills yet</h3>
            <p>Create your first skill to start teaching.</p>

            <Link
              to="/add-skill"
              className="primary-btn"
              style={{ marginTop: 12 }}
            >
              Create Skill
            </Link>
          </div>
        ) : (
          <div className="mentor-skills-table panel-card">
            <div className="crud-table-wrap">
              <table className="crud-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Level</th>
                    <th>Lessons</th>
                    <th>Enrolled</th>
                    <th>Rating</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {skills.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.title}</strong>
                      </td>

                      <td>
                        <span className="pill small">{s.category}</span>
                      </td>

                      <td style={{ color: "var(--text-soft)" }}>{s.level}</td>

                      <td style={{ color: "var(--text-soft)" }}>
                        {s.lesson_count}
                      </td>

                      <td style={{ color: "var(--text-soft)" }}>
                        {s.enrollment_count || 0}
                      </td>

                      <td>
                        {s.average_rating > 0 ? `⭐ ${s.average_rating}` : "—"}
                      </td>

                      <td>
                        <div
                          style={{
                            display: "flex",
                            gap: 6,
                            flexWrap: "wrap",
                          }}
                        >
                          <Link
                            to={`/skills/${s.id}`}
                            className="ghost-btn small-btn"
                          >
                            👁 View
                          </Link>

                          <Link
                            to={`/edit-skill/${s.id}`}
                            className="ghost-btn small-btn"
                          >
                            ✏️ Edit
                          </Link>

                          <Link
                            to={`/mentor/skills/${s.id}/lessons`}
                            className="primary-btn small-btn"
                          >
                            + Lesson
                          </Link>

                          <button
                            className="ghost-btn small-btn"
                            style={{
                              color: "#f87171",
                              borderColor: "rgba(248,113,113,.35)",
                            }}
                            onClick={() => handleDelete(s)}
                            disabled={deleting === s.id}
                          >
                            {deleting === s.id ? "Deleting…" : "🗑️ Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}