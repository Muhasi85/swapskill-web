import { Link } from "react-router-dom";
import landingLearningImage from "../assets/landing-learning.jpg";

export default function Home() {
  return (
    <div className="home-page">
      <nav className="home-nav">
        <h2 style={{ fontWeight: 800, fontSize: "1.3rem" }}>
          SWAPXSKILL
        </h2>
      </nav>

      <div className="home-hero">
        <div className="home-hero-copy">
          <p className="eyebrow" style={{ justifyContent: "center", display: "flex", marginBottom: 12 }}>
            Your Learning Journey Starts Here
          </p>

          <h1>
            Learn Skills.<br />Teach What You Know.
          </h1>

          <p>
            Join a community of learners and mentors. Enroll in structured skill paths,
            track your progress, and connect with experts.
          </p>

          <div className="home-btns">
            <Link to="/register" className="primary-btn">Get Started</Link>
            <Link to="/login" className="ghost-btn">Login</Link>
          </div>
        </div>

        <div className="home-visual-panel" aria-hidden="true">
          <div className="home-visual-card">
            <div className="home-visual-top">
              <span>Skill Exchange</span>
              <strong>1:1</strong>
            </div>
            <img
              className="home-learning-image"
              src={landingLearningImage}
              alt=""
            />
            <div className="home-progress-preview">
              <span>Find a mentor</span>
              <strong>Teach. Learn. Grow.</strong>
              <p>Swap practical skills with people who are learning right now.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="home-features">
        {[
          { icon: "01", title: "Structured Learning Paths", desc: "Follow step-by-step lessons with videos, PDFs, and progress tracking built right in." },
          { icon: "02", title: "Expert Mentors", desc: "Learn from community mentors who share real-world knowledge and practical skills." },
          { icon: "03", title: "Track Your Progress", desc: "See exactly how far you've come with per-lesson completion and overall progress scores." },
          { icon: "04", title: "Ratings & Reviews", desc: "Read honest peer reviews before enrolling. Leave feedback to help other learners." },
          { icon: "05", title: "Leaderboard", desc: "Compete with other learners. See who's learning the most and climb the rankings." },
          { icon: "06", title: "Notifications", desc: "Stay up to date with enrollment alerts, review notifications, and community messages." },
        ].map((feature) => (
          <div key={feature.title} className="feature-card">
            <div className="feature-icon">{feature.icon}</div>
            <h3>{feature.title}</h3>
            <p>{feature.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
