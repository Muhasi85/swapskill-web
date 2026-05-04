import { useEffect, useMemo, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function Matches() {
  const [matches, setMatches] = useState([]);
  const [mySkills, setMySkills] = useState([]);
  const [msg, setMsg] = useState("");
  const [formByUser, setFormByUser] = useState({});

  const load = async () => {
    try {
      const [m, s] = await Promise.all([
        api.get("/matches/"),
        api.get("/my/skills/"),
      ]);
      setMatches(m.data || []);
      setMySkills(s.data || []);
    } catch {
      setMsg("Unable to load matches");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const offers = useMemo(
    () => mySkills.filter((x) => x.skill_type === "offer").map((x) => x.name),
    [mySkills]
  );

  const learns = useMemo(
    () => mySkills.filter((x) => x.skill_type === "learn").map((x) => x.name),
    [mySkills]
  );

  const setUserForm = (userId, nextValues) => {
    setFormByUser((prev) => ({
      ...prev,
      [userId]: {
        ...(prev[userId] || {}),
        ...nextValues,
      },
    }));
  };

  const getInitialForm = (user) => {
    return (
      formByUser[user.user_id] || {
        offered_skill: user.learn_from_me?.[0] || offers[0] || "",
        requested_skill: user.teach_me?.[0] || learns[0] || "",
        message: `Hi ${user.name}, I’d like to swap skills with you.`,
      }
    );
  };

  const sendRequest = async (user) => {
    const form = getInitialForm(user);

    if (!form.offered_skill || !form.requested_skill) {
      setMsg("Please choose both offered skill and requested skill");
      return;
    }

    try {
      await api.post("/swap-requests/", {
        to_user_id: user.user_id,
        offered_skill: form.offered_skill,
        requested_skill: form.requested_skill,
        message: form.message,
      });

      setMsg(`Swap request sent to ${user.name}`);
    } catch (err) {
      setMsg(err.response?.data?.error || "Unable to send request");
    }
  };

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

  const trustLabel = (rating, reviews) => {
    if (reviews >= 5 && rating >= 4.5) return "Top Rated";
    if (reviews >= 3 && rating >= 4) return "Trusted User";
    if (reviews > 0) return "Reviewed";
    return "New User";
  };

  return (
    <Layout>
      <div className="section-title">
        <h2>Recommended Matches</h2>
        <p>
          Users are ranked based on skill fit, mutual exchange potential, and peer trust.
        </p>
      </div>

      {msg && <div className="toast-msg">{msg}</div>}

      <div className="grid two top-space">
        {matches.length ? (
          matches.map((m) => {
            const form = getInitialForm(m);

            return (
              <div className="panel-card match-card" key={m.user_id}>
                <div className="match-card-top">
                  <div>
                    <h3>{m.name}</h3>
                    <p className="soft-text">{m.email}</p>

                    <div className="match-trust-row">
  <span className="trust-pill">
    ⭐ {(m.average_rating || 0).toFixed(1)}
  </span>
</div>
                  </div>

                  <div className="match-meta">
                    <span className={scoreClass(m.match_score)}>
                      {m.match_score}% Match
                    </span>
                    <span className="match-type-badge">
                      {typeLabel(m.match_type)}
                    </span>
                  </div>
                </div>

                <p className="match-reason">
                  <strong>Why matched:</strong> {m.match_reason}
                </p>

                <div className="skill-group">
                  <p>
                    <strong>Can teach you:</strong>
                  </p>
                  <div className="skill-chip-wrap">
                    {m.teach_me?.length ? (
                      m.teach_me.map((x) => (
                        <span key={x} className="skill-chip teach-chip">
                          {x}
                        </span>
                      ))
                    ) : (
                      <span className="soft-text">No direct teaching match</span>
                    )}
                  </div>
                </div>

                <div className="skill-group">
                  <p>
                    <strong>Wants from you:</strong>
                  </p>
                  <div className="skill-chip-wrap">
                    {m.learn_from_me?.length ? (
                      m.learn_from_me.map((x) => (
                        <span key={x} className="skill-chip learn-chip">
                          {x}
                        </span>
                      ))
                    ) : (
                      <span className="soft-text">No reverse match</span>
                    )}
                  </div>
                </div>

                <div className="form-stack">
                  <select
                    className="swap-input"
                    value={form.offered_skill}
                    onChange={(e) =>
                      setUserForm(m.user_id, {
                        offered_skill: e.target.value,
                      })
                    }
                  >
                    <option value="">Choose what you will teach</option>
                    {(m.learn_from_me || []).map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>

                  <select
                    className="swap-input"
                    value={form.requested_skill}
                    onChange={(e) =>
                      setUserForm(m.user_id, {
                        requested_skill: e.target.value,
                      })
                    }
                  >
                    <option value="">Choose what you want to learn</option>
                    {(m.teach_me || []).map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>

                  <textarea
                    className="swap-input"
                    rows={3}
                    placeholder="Add a friendly message"
                    value={form.message}
                    onChange={(e) =>
                      setUserForm(m.user_id, { message: e.target.value })
                    }
                  />

                  <button
                    className="primary-btn"
                    onClick={() => sendRequest(m)}
                  >
                    Send Swap Request
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="panel-card">
            <h3>No matches yet</h3>
            <p>
              Add more skills in <strong>My Skills</strong> to discover peer
              matches.
            </p>
          </div>
        )}
      </div>
    </Layout>
  );
}