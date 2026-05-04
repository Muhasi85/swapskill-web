import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import StatCard from "../components/StatCard";
import api from "../services/api";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const [summary, setSummary] = useState({
    credits: 0,
    my_skills_count: 0,
    active_swaps: 0,
    completed_swaps: 0,
    pending_incoming: 0,
    chart: [],
  });
  const [enrollments, setEnrollments] = useState([]);
  const [matches, setMatches] = useState([]);
  const name = localStorage.getItem("userName") || "Learner";

  useEffect(() => {
    const load = async () => {
      try {
        const [sumRes, enrollRes, matchRes] = await Promise.all([
          api.get("/dashboard/summary/"),
          api.get("/my/enrollments/"),
          api.get("/matches/"),
        ]);

        setSummary(sumRes.data || {});
        setEnrollments(enrollRes.data || []);
        setMatches((matchRes.data || []).slice(0, 3));
      } catch (err) {
        console.error("Dashboard load failed", err);
      }
    };

    load();
  }, []);

  const scoreClass = (score) => {
    if (score >= 90) return "score-badge excellent";
    if (score >= 70) return "score-badge good";
    return "score-badge normal";
  };

  const typeLabel = (type) => {
    if (type === "perfect") return "Perfect Match";
    if (type === "learning") return "Learning Match";
    if (type === "teaching") return "Teaching Match";
    return "Skill Match";
  };

  const topMatch = matches[0];

  const maxCompleted = Math.max(
    1,
    ...(summary.chart || []).map((item) => item.completed || 0)
  );

  const maxSessions = Math.max(
    1,
    ...(summary.chart || []).map((item) => item.sessions || 0)
  );

  const getCompletedPercent = (value) =>
    Math.round(((value || 0) / maxCompleted) * 100);

  const getSessionsPercent = (value) =>
    Math.round(((value || 0) / maxSessions) * 100);

  return (
    <Layout>
      <section className="premium-hero">
        <div className="premium-hero-content">
          <span className="hero-pill">SwapXSkill</span>
          <h2>Welcome back, {name}! 👋</h2>
          <p>
            Manage your swaps, track progress, grow credits, and discover your
            best learning partners from one place.
          </p>

          <div className="hero-actions">
            <Link to="/matches" className="primary-btn premium-btn">
              Find Matches
            </Link>
            <Link to="/my-skills" className="ghost-btn premium-outline-btn">
              Update My Skills
            </Link>
          </div>
        </div>

        <div className="premium-hero-side">
          <div className="hero-mini-card">
            <span className="mini-label">Pending Requests</span>
            <strong>{summary.pending_incoming || 0}</strong>
            <p>Review new swap requests waiting for your response.</p>
          </div>
        </div>
      </section>

      <div className="grid four top-space">
        <div className="premium-stat-wrap">
          <StatCard
            title="Credits"
            value={summary.credits || 0}
            hint="Earn by teaching"
            color="#7c3aed"
          />
        </div>
        <div className="premium-stat-wrap">
          <StatCard
            title="My Skills"
            value={summary.my_skills_count || 0}
            hint="Offer + learn skills"
            color="#10b981"
          />
        </div>
        <div className="premium-stat-wrap">
          <StatCard
            title="Active Swaps"
            value={summary.active_swaps || 0}
            hint="Ongoing exchanges"
            color="#f59e0b"
          />
        </div>
        <div className="premium-stat-wrap">
          <StatCard
            title="Completed"
            value={summary.completed_swaps || 0}
            hint="Finished sessions"
            color="#3b82f6"
          />
        </div>
      </div>

      <div className="grid two top-space">
        <div className="panel-card premium-panel">
          <div className="panel-head">
            <div>
              <h3>Swap Progress</h3>
              <p className="soft-text">
                Monthly overview of completed swaps and scheduled sessions.
              </p>
            </div>
            <Link
              to="/active-swaps"
              className="ghost-btn premium-outline-btn small-btn"
            >
              Manage
            </Link>
          </div>

          <div className="premium-chart-list">
            {(summary.chart || []).map((item) => (
              <div key={item.label} className="premium-chart-row">
                <div className="premium-chart-top">
                  <span className="bar-label">{item.label}</span>
                  <span className="bar-meta">
                    {item.completed} completed · {item.sessions} sessions
                  </span>
                </div>

                <div className="progress-dual">
                  <div className="progress-track purple-track">
                    <div
                      className="progress-fill purple-fill"
                      style={{ width: `${getCompletedPercent(item.completed)}%` }}
                    ></div>
                  </div>

                  <div className="progress-track blue-track">
                    <div
                      className="progress-fill blue-fill"
                      style={{ width: `${getSessionsPercent(item.sessions)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card premium-panel highlight-panel">
          <div className="panel-head">
            <div>
              <h3>Top Match</h3>
              <p className="soft-text">
                Your strongest current skill-swap opportunity.
              </p>
            </div>
            <Link
              to="/matches"
              className="ghost-btn premium-outline-btn small-btn"
            >
              View All
            </Link>
          </div>

          {topMatch ? (
            <div className="top-match-card">
              <div className="top-match-head">
                <div>
                  <h4>{topMatch.name}</h4>
                  <p>{topMatch.match_reason}</p>
                </div>
                <div className="match-meta">
                  <span className={scoreClass(topMatch.match_score)}>
                    {topMatch.match_score}% Match
                  </span>
                  <span className="match-type-badge">
                    {typeLabel(topMatch.match_type)}
                  </span>
                </div>
              </div>

              <div className="skill-group">
                <p>
                  <strong>Can teach you</strong>
                </p>
                <div className="skill-chip-wrap">
                  {(topMatch.teach_me || []).map((skill) => (
                    <span key={skill} className="skill-chip teach-chip">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="skill-group">
                <p>
                  <strong>Wants from you</strong>
                </p>
                <div className="skill-chip-wrap">
                  {(topMatch.learn_from_me || []).map((skill) => (
                    <span key={skill} className="skill-chip learn-chip">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="card-actions top-space-sm">
                <Link to="/matches" className="primary-btn premium-btn">
                  Send Request
                </Link>
              </div>
            </div>
          ) : (
            <p className="empty-hint">
              Add skills you can offer and skills you want to learn to get your
              best match.
            </p>
          )}
        </div>
      </div>

      <div className="grid two top-space">
        <div className="panel-card premium-panel">
          <div className="panel-head">
            <div>
              <h3>My Learning Progress</h3>
              <p className="soft-text">
                Continue the skills you are already exploring.
              </p>
            </div>
          </div>

          {enrollments.length ? (
            <div className="enrollment-stack">
              {enrollments.slice(0, 4).map((e) => (
                <div
                  key={e.id}
                  className="enrollment-item premium-enrollment-item"
                >
                  <div className="enrollment-info">
                    <strong>{e.skill_title}</strong>
                    <span className="enrollment-cat">
                      {e.skill_category} · {e.skill_level}
                    </span>
                  </div>

                  <div className="progress-wrap">
                    <div className="progress-bar-bg premium-progress-bg">
                      <div
                        className="progress-bar-fill premium-progress-fill"
                        style={{ width: `${e.progress}%` }}
                      ></div>
                    </div>
                    <span className="progress-label">{e.progress}%</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-hint">
              You have not enrolled in any learning paths yet.
            </p>
          )}
        </div>

        <div className="panel-card premium-panel">
          <div className="panel-head">
            <div>
              <h3>Quick Actions</h3>
              <p className="soft-text">
                Jump directly into the most important parts of the platform.
              </p>
            </div>
          </div>

          <div className="quick-action-grid premium-action-grid">
            <Link to="/my-skills" className="quick-action-card">
              <span>Add My Skills</span>
              <small>Update offer and learn skills</small>
            </Link>

            <Link to="/swap-requests" className="quick-action-card">
              <span>Review Requests</span>
              <small>Accept or reject swap invites</small>
            </Link>

            <Link to="/wallet" className="quick-action-card">
              <span>Open Wallet</span>
              <small>Track credit earnings and spending</small>
            </Link>

            <Link to="/skills" className="quick-action-card">
              <span>Explore Content</span>
              <small>Continue structured learning</small>
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}