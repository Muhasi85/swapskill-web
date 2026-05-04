import { Link } from "react-router-dom";

const LEVEL_COLORS = { Beginner: "#10b981", Intermediate: "#f59e0b", Advanced: "#ef4444" };

function StarRating({ rating }) {
  return (
    <div className="star-rating">
      {[1,2,3,4,5].map((i) => (
        <span key={i} className={i <= Math.round(rating) ? "star filled" : "star"}>★</span>
      ))}
      <span className="rating-num">{rating > 0 ? rating.toFixed(1) : "No reviews"}</span>
    </div>
  );
}

export default function SkillCard({ skill, onEnroll, onFavorite, onUnfavorite, isFavorite }) {
  const levelColor = LEVEL_COLORS[skill.level] || "#7c3aed";

  return (
    <div className="skill-card">
      {skill.thumbnail_url && (
        <div className="skill-thumbnail">
          <img src={skill.thumbnail_url} alt={skill.title} onError={(e) => e.target.style.display="none"} />
        </div>
      )}
      <div className="skill-card-body">
        <div className="skill-card-top">
          <span className="pill">{skill.category}</span>
          <span className="level-badge" style={{ background: `${levelColor}22`, color: levelColor, border: `1px solid ${levelColor}44` }}>
            {skill.level}
          </span>
        </div>

        <h3 className="skill-card-title">{skill.title}</h3>
        <p className="skill-card-desc">{skill.description?.substring(0, 90)}{skill.description?.length > 90 ? "..." : ""}</p>

        <StarRating rating={skill.average_rating || 0} />

        <div className="skill-meta-row">
          <span title="Lessons">📖 {skill.lesson_count} lessons</span>
          <span title="Enrolled">👥 {skill.enrollment_count || 0}</span>
          {skill.tags?.length > 0 && <span className="tag-chip">{skill.tags[0]}</span>}
        </div>

        <p className="skill-mentor">by {skill.mentor_name}</p>

        <div className="skill-card-actions">
          <Link to={`/skills/${skill.id}`} className="primary-btn small-btn">View Details</Link>
          {onEnroll && <button className="ghost-btn small-btn" onClick={() => onEnroll(skill.id)}>Enroll</button>}
          {onFavorite && !isFavorite && (
            <button className="ghost-btn small-btn" onClick={() => onFavorite(skill.id)} title="Save to favorites">♡</button>
          )}
          {onUnfavorite && isFavorite && (
            <button className="danger-btn small-btn" onClick={() => onUnfavorite(skill.id)} title="Remove favorite">♥</button>
          )}
        </div>
      </div>
    </div>
  );
}
