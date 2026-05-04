import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";
import { Link } from "react-router-dom";

export default function ActiveSwaps() {
  const [swaps, setSwaps] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [forms, setForms] = useState({});
  const [msg, setMsg] = useState("");
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });

  const load = async () => {
    try {
      const [activeRes, sessionRes, allSwapRes] = await Promise.all([
        api.get("/active-swaps/"),
        api.get("/swap-sessions/"),
        api.get("/swap-requests/"),
      ]);

      const activeSwaps = activeRes.data || [];
      const completedSwaps = (allSwapRes.data || []).filter(
        (s) => s.status === "completed"
      );

      setSwaps([...activeSwaps, ...completedSwaps]);
      setSessions(sessionRes.data || []);
    } catch {
      setMsg("Unable to load active swaps");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const schedule = async (swapId) => {
    const form = forms[swapId] || {};

    if (!form.scheduled_for) {
      setMsg("Please select session date and time");
      return;
    }

    try {
      await api.post("/swap-sessions/", {
        swap_id: swapId,
        scheduled_for: form.scheduled_for,
        duration_minutes: form.duration_minutes || 60,
        meeting_link: form.meeting_link || "",
        notes: form.notes || "",
      });

      setMsg("Session scheduled successfully");
      load();
    } catch (err) {
      setMsg(err.response?.data?.error || "Unable to schedule");
    }
  };

  const completeSwap = async (swapId) => {
    try {
      await api.post(`/swap-requests/${swapId}/respond/`, {
        action: "complete",
      });

      setMsg("Swap marked as completed");
      load();
    } catch (err) {
      setMsg(err.response?.data?.error || "Unable to complete swap");
    }
  };

  const submitReview = async () => {
    if (!reviewModal) return;

    try {
      await api.post(`/swaps/${reviewModal.id}/reviews/`, {
        rating: reviewForm.rating,
        comment: reviewForm.comment,
      });

      setMsg("Review submitted successfully");
      setReviewModal(null);
      setReviewForm({ rating: 5, comment: "" });
      load();
    } catch (err) {
      setMsg(err.response?.data?.error || "Failed to submit review");
    }
  };

  return (
    <Layout>
      <div className="section-title">
        <h2>Active Swaps</h2>
        <p>
          Accepted swaps, scheduling, premium session room, and completed swap
          feedback live here.
        </p>
      </div>

      {msg && <div className="toast-msg">{msg}</div>}

      <div className="grid two top-space">
        {swaps.length ? (
          swaps.map((s) => {
            const partner = s.is_mine ? s.to_user.name : s.from_user.name;
            const swapSessions = sessions.filter((x) => x.swap_id === s.id);
            const latestSession = swapSessions[swapSessions.length - 1];

            return (
              <div className="panel-card" key={s.id}>
                <h3>{partner}</h3>

                <p>
                  <strong>You teach:</strong> {s.offered_skill}
                </p>

                <p>
                  <strong>You learn:</strong> {s.requested_skill}
                </p>

                <p>
                  Status:{" "}
                  <span className={`status-pill ${s.status}`}>
                    {s.status}
                  </span>
                </p>

                <div className="card-actions">
                  <Link
                    className="ghost-btn purple-outline-btn"
                    to={`/swap-chat/${s.id}`}
                  >
                    Open Chat
                  </Link>

                  {s.status === "accepted" && latestSession && (
                    <Link
                      className="primary-btn"
                      to={`/session-room/${latestSession.id}`}
                    >
                      🎥 Start Session
                    </Link>
                  )}

                  {s.status === "accepted" && !latestSession && (
                    <button className="ghost-btn" disabled>
                      Schedule session first
                    </button>
                  )}

                  {s.status === "accepted" && (
                    <button
                      className="primary-btn"
                      onClick={() => completeSwap(s.id)}
                    >
                      Mark as Completed
                    </button>
                  )}

                  {s.status === "completed" && (
                    <button
                      className="primary-btn"
                      onClick={() => setReviewModal(s)}
                    >
                      ⭐ Rate Swap
                    </button>
                  )}
                </div>

                {s.status === "accepted" && (
                  <div className="schedule-box">
                    <input
                      type="datetime-local"
                      value={forms[s.id]?.scheduled_for || ""}
                      onChange={(e) =>
                        setForms({
                          ...forms,
                          [s.id]: {
                            ...(forms[s.id] || {}),
                            scheduled_for: e.target.value,
                          },
                        })
                      }
                    />

                    <input
                      type="number"
                      placeholder="Duration in minutes"
                      value={forms[s.id]?.duration_minutes || 60}
                      onChange={(e) =>
                        setForms({
                          ...forms,
                          [s.id]: {
                            ...(forms[s.id] || {}),
                            duration_minutes: e.target.value,
                          },
                        })
                      }
                    />

                    <input
                      placeholder="Meeting link optional"
                      value={forms[s.id]?.meeting_link || ""}
                      onChange={(e) =>
                        setForms({
                          ...forms,
                          [s.id]: {
                            ...(forms[s.id] || {}),
                            meeting_link: e.target.value,
                          },
                        })
                      }
                    />

                    <textarea
                      rows={2}
                      placeholder="Session notes"
                      value={forms[s.id]?.notes || ""}
                      onChange={(e) =>
                        setForms({
                          ...forms,
                          [s.id]: {
                            ...(forms[s.id] || {}),
                            notes: e.target.value,
                          },
                        })
                      }
                    />

                    <button
                      className="primary-btn"
                      onClick={() => schedule(s.id)}
                    >
                      Schedule Session
                    </button>
                  </div>
                )}

                <div className="inner-list">
                  {swapSessions.map((sess) => (
                    <div className="session-item" key={sess.id}>
                      <strong>
                        {new Date(sess.scheduled_for).toLocaleString()}
                      </strong>

                      <p>
                        {sess.duration_minutes} mins · {sess.status} · Room:{" "}
                        {sess.room_status || "not_started"}
                      </p>

                      <div className="card-actions" style={{ marginTop: 8 }}>
                        <Link
                          className="primary-btn small-btn"
                          to={`/session-room/${sess.id}`}
                        >
                          🎥 Open Session Room
                        </Link>

                        {sess.meeting_link && (
                          <a
                            href={sess.meeting_link}
                            target="_blank"
                            rel="noreferrer"
                            className="ghost-btn"
                          >
                            External Link
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        ) : (
          <div className="panel-card">
            <h3>No active swaps</h3>
            <p>Accept a swap request to start scheduling sessions.</p>
          </div>
        )}
      </div>

      {reviewModal && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3>Rate Completed Swap</h3>

            <label>Rating</label>
            <select
              value={reviewForm.rating}
              onChange={(e) =>
                setReviewForm({
                  ...reviewForm,
                  rating: Number(e.target.value),
                })
              }
            >
              <option value={5}>5 - Excellent</option>
              <option value={4}>4 - Very Good</option>
              <option value={3}>3 - Good</option>
              <option value={2}>2 - Fair</option>
              <option value={1}>1 - Poor</option>
            </select>

            <label style={{ marginTop: 12 }}>Comment</label>
            <textarea
              rows={4}
              placeholder="Write your feedback..."
              value={reviewForm.comment}
              onChange={(e) =>
                setReviewForm({
                  ...reviewForm,
                  comment: e.target.value,
                })
              }
            />

            <div className="modal-actions">
              <button className="primary-btn" onClick={submitReview}>
                Submit Review
              </button>

              <button
                className="ghost-btn"
                onClick={() => setReviewModal(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}