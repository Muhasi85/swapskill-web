import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

function StarPicker({ value, onChange }) {
  return (
    <div className="star-picker">
      {[1,2,3,4,5].map((i) => (
        <span key={i} className={i <= value ? "star filled clickable" : "star clickable"} onClick={() => onChange(i)}>★</span>
      ))}
    </div>
  );
}

export default function SkillDetails() {
  const { id } = useParams();
  const [skill, setSkill] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const [message, setMessage] = useState("");
  const [isFav, setIsFav] = useState(false);
  const [enrolled, setEnrolled] = useState(false);

  useEffect(() => {
    api.get(`/skills/${id}/`).then((r) => setSkill(r.data)).catch(() => {});
    api.get(`/skills/${id}/reviews/`).then((r) => setReviews(r.data)).catch(() => setReviews([]));
    api.get("/favorites/").then((r) => {
      setIsFav(r.data.some((f) => f.skill_id === parseInt(id)));
    }).catch(() => {});
    api.get("/my/enrollments/").then((r) => {
      setEnrolled(r.data.some((e) => e.skill === parseInt(id)));
    }).catch(() => {});
  }, [id]);

  const enroll = async () => {
    try {
      await api.post(`/skills/${id}/enroll/`);
      setEnrolled(true);
      setMessage("✅ Enrolled successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (e) {
      setMessage(e.response?.data?.message || "Could not enroll");
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const toggleFav = async () => {
    if (isFav) {
      await api.delete(`/favorites/${id}/remove/`).catch(() => {});
      setIsFav(false);
    } else {
      await api.post("/favorites/", { skill_id: id }).catch(() => {});
      setIsFav(true);
    }
  };

  const submitReview = async () => {
    if (!reviewForm.comment.trim()) { setMessage("Please write a comment"); return; }
    try {
      await api.post(`/skills/${id}/reviews/`, reviewForm);
      const r = await api.get(`/skills/${id}/reviews/`);
      setReviews(r.data);
      setReviewForm({ rating: 5, comment: "" });
      setMessage("✅ Review submitted!");
      setTimeout(() => setMessage(""), 3000);
    } catch (e) {
      setMessage(e.response?.data?.error || "Could not submit review");
      setTimeout(() => setMessage(""), 3000);
    }
  };

  if (!skill) return <Layout><div className="panel-card">Loading skill details...</div></Layout>;

  const avgRating = reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1) : null;

  return (
    <Layout>
      <div className="detail-hero">
        <div className="detail-hero-top">
          <span className="pill">{skill.category}</span>
          <span className="level-badge">{skill.level}</span>
          {skill.tags?.map((t) => <span key={t} className="tag-chip">{t}</span>)}
        </div>
        <h2>{skill.title}</h2>
        <p className="detail-desc">{skill.description}</p>
        <p className="skill-mentor" style={{ marginTop: 8 }}>by {skill.mentor_name}</p>

        <div className="detail-meta">
          <span>📖 {skill.lesson_count} lessons</span>
          <span>👥 {skill.enrollment_count || 0} enrolled</span>
          {avgRating && <span>⭐ {avgRating} ({reviews.length} reviews)</span>}
        </div>

        <div className="card-actions" style={{ marginTop: 16 }}>
          {!enrolled
            ? <button className="primary-btn" onClick={enroll}>Enroll Now</button>
            : <Link className="primary-btn" to={`/lessons/${skill.id}`}>Continue Learning →</Link>
          }
          <button className={`ghost-btn${isFav ? " fav-active" : ""}`} onClick={toggleFav}>
            {isFav ? "♥ Saved" : "♡ Save"}
          </button>
          <Link className="ghost-btn" to={`/lessons/${skill.id}`}>View Lessons</Link>
        </div>
        {message && <div className="toast-msg" style={{ marginTop: 12 }}>{message}</div>}
      </div>

      <div className="grid two top-space">
        {/* Lessons */}
        <div className="panel-card">
          <h3>Learning Path</h3>
          <ol className="lesson-path-list">
            {(skill.lessons || []).map((lesson) => (
              <li key={lesson.id} className="lesson-path-item">
                <div className="lesson-num">{lesson.order}</div>
                <div className="lesson-info">
                  <strong>{lesson.title}</strong>
                  <p className="lesson-desc-small">{lesson.description}</p>
                  {lesson.duration_minutes > 0 && <span className="lesson-duration">⏱ {lesson.duration_minutes} min</span>}
                  <div className="lesson-links">
                    {lesson.video_url && <a href={lesson.video_url} target="_blank" rel="noreferrer" className="mini-link">▶ Video</a>}
                    {lesson.video_file && <a href={lesson.video_file} target="_blank" rel="noreferrer" className="mini-link">▶ Watch</a>}
                    {lesson.pdf_file && <a href={lesson.pdf_file} target="_blank" rel="noreferrer" className="mini-link">📄 PDF</a>}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Reviews */}
        <div className="panel-card">
          <h3>Reviews & Ratings</h3>
          {reviews.length > 0 && (
            <div className="rating-summary">
              <span className="big-rating">{avgRating}</span>
              <div>
                <div className="star-rating">
                  {[1,2,3,4,5].map((i) => (
                    <span key={i} className={i <= Math.round(avgRating) ? "star filled" : "star"}>★</span>
                  ))}
                </div>
                <span style={{ color: "#94a3b8", fontSize: "0.85rem" }}>{reviews.length} reviews</span>
              </div>
            </div>
          )}

          <div className="reviews-list">
            {reviews.length ? reviews.map((r) => (
              <div key={r.id} className="review-item">
                <div className="review-header">
                  <strong>{r.user_name}</strong>
                  <div className="star-rating small">
                    {[1,2,3,4,5].map((i) => <span key={i} className={i <= r.rating ? "star filled" : "star"}>★</span>)}
                  </div>
                </div>
                <p className="review-comment">{r.comment}</p>
                <p className="notif-time">{r.created_at ? new Date(r.created_at).toLocaleDateString() : ""}</p>
              </div>
            )) : <p className="empty-hint">No reviews yet. Be the first!</p>}
          </div>

          <div className="add-review" style={{ marginTop: 18 }}>
            <h4>Leave a Review</h4>
            <StarPicker value={reviewForm.rating} onChange={(v) => setReviewForm({ ...reviewForm, rating: v })} />
            <textarea
              className="form-stack"
              rows={3}
              placeholder="Share your experience..."
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              style={{ width: "100%", marginTop: 8, background: "rgba(255,255,255,.05)", border: "1px solid rgba(133,151,185,.16)", color: "white", borderRadius: 12, padding: "10px 14px" }}
            />
            <button className="primary-btn small-btn" style={{ marginTop: 8 }} onClick={submitReview}>Submit Review</button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
