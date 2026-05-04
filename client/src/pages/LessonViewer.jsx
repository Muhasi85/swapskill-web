import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { useParams, Link } from "react-router-dom";
import api from "../services/api";

export default function LessonViewer() {
  const { skillId } = useParams();
  const [lessons, setLessons] = useState([]);
  const [active, setActive] = useState(0);
  const [completed, setCompleted] = useState(new Set());
  const [skill, setSkill] = useState(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    api.get(`/skills/${skillId}/`).then((r) => setSkill(r.data)).catch(() => {});
    api.get(`/skills/${skillId}/lessons/`).then((r) => setLessons(r.data)).catch(() => {});
    api.get("/my/enrollments/").then((r) => {
      const e = r.data.find((en) => en.skill === parseInt(skillId));
      if (e) {
        setProgress(e.progress);
        setCompleted(new Set(e.completed_lessons || []));
      }
    }).catch(() => {});
  }, [skillId]);

  const markComplete = async (lessonId) => {
    try {
      const r = await api.post(`/my/progress/${skillId}/`, { lesson_id: lessonId });
      setCompleted((prev) => new Set([...prev, lessonId]));
      setProgress(r.data.progress);
    } catch {}
  };

  const currentLesson = lessons[active];
  const isCourseCompleted = progress >= 100;

  return (
    <Layout>
      <div className="section-title">
        <h2>{skill?.title || "Lesson Viewer"}</h2>

        <div className="progress-wrap" style={{ marginTop: 8, maxWidth: 420 }}>
          <div className="progress-bar-bg">
            <div
              className="progress-bar-fill"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <span className="progress-label">{progress}% complete</span>
        </div>

        {isCourseCompleted && (
          <div
            className="panel-card"
            style={{
              marginTop: 16,
              padding: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h3 style={{ marginBottom: 6 }}>🎉 Course Completed</h3>
              <p className="soft-text">
                You have completed all lessons in this skill path. Your certificate is now unlocked.
              </p>
            </div>

            <Link to={`/certificate/${skillId}`} className="primary-btn">
              View Certificate
            </Link>
          </div>
        )}
      </div>

      <div className="lesson-viewer-layout">
        {/* Sidebar nav */}
        <div className="lesson-nav panel-card">
          <h4>Lessons</h4>
          <ul className="lesson-nav-list">
            {lessons.map((l, i) => (
              <li
                key={l.id}
                className={`lesson-nav-item${i === active ? " active" : ""}${completed.has(l.id) ? " done" : ""}`}
                onClick={() => setActive(i)}
              >
                <span className="lesson-nav-num">
                  {completed.has(l.id) ? "✓" : l.order}
                </span>
                <span>{l.title}</span>
                {l.duration_minutes > 0 && (
                  <span className="lesson-nav-time">{l.duration_minutes}m</span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Content */}
        <div className="lesson-content panel-card">
          {currentLesson ? (
            <>
              <div className="lesson-content-header">
                <h3>{currentLesson.title}</h3>
                {completed.has(currentLesson.id) ? (
                  <span className="progress-pill done">✅ Completed</span>
                ) : (
                  <button
                    className="primary-btn small-btn"
                    onClick={() => markComplete(currentLesson.id)}
                  >
                    Mark Complete
                  </button>
                )}
              </div>

              <p className="lesson-full-desc">{currentLesson.description}</p>

              {currentLesson.video_url && (
                <div className="video-embed-wrap">
                  <iframe
                    src={currentLesson.video_url.replace("watch?v=", "embed/")}
                    title={currentLesson.title}
                    allowFullScreen
                    className="video-embed"
                  ></iframe>
                </div>
              )}

              {currentLesson.video_file && (
                <video
                  controls
                  className="video-embed"
                  style={{ borderRadius: 12, width: "100%", marginTop: 14 }}
                >
                  <source src={currentLesson.video_file} />
                </video>
              )}

              {currentLesson.pdf_file && (
                <div className="lesson-links">
                  <a
                    href={currentLesson.pdf_file}
                    target="_blank"
                    rel="noreferrer"
                    className="ghost-btn"
                  >
                    📄 View PDF
                  </a>

                  <a
                    href={currentLesson.pdf_file}
                    download
                    className="primary-btn"
                  >
                    ⬇ Download PDF
                  </a>
                </div>
              )}

              <div className="lesson-nav-btns">
                {active > 0 && (
                  <button
                    className="ghost-btn"
                    onClick={() => setActive(active - 1)}
                  >
                    ← Previous
                  </button>
                )}

                {active < lessons.length - 1 && (
                  <button
                    className="primary-btn"
                    onClick={() => setActive(active + 1)}
                  >
                    Next →
                  </button>
                )}

                {active === lessons.length - 1 && !isCourseCompleted && (
                  <Link to={`/skills/${skillId}`} className="primary-btn">
                    🎉 Finish & Review
                  </Link>
                )}

                {active === lessons.length - 1 && isCourseCompleted && (
                  <Link to={`/certificate/${skillId}`} className="primary-btn">
                    🏆 View Certificate
                  </Link>
                )}
              </div>
            </>
          ) : (
            <p className="empty-hint">No lessons available yet.</p>
          )}
        </div>
      </div>
    </Layout>
  );
}