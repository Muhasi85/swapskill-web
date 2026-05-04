import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ name: "", bio: "" });
  const [pwForm, setPwForm] = useState({
    old_password: "",
    new_password: "",
    confirm: "",
  });
  const [msg, setMsg] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [stats, setStats] = useState({ enrolled: 0, favorites: 0 });
  const [ratingInfo, setRatingInfo] = useState({
    average_rating: 0,
    review_count: 0,
    recent_reviews: [],
  });

  useEffect(() => {
    api
      .get("/auth/profile/")
      .then((r) => {
        setUser(r.data);
        setForm({ name: r.data.name, bio: r.data.bio || "" });

        api
          .get(`/users/${r.data.id}/swap-rating/`)
          .then((res) => setRatingInfo(res.data))
          .catch(() => {});
      })
      .catch(() => {
        setError(true);
      });

    api
      .get("/my/enrollments/")
      .then((r) =>
        setStats((s) => ({
          ...s,
          enrolled: r.data.length,
        }))
      )
      .catch(() => {});

    api
      .get("/favorites/")
      .then((r) =>
        setStats((s) => ({
          ...s,
          favorites: r.data.length,
        }))
      )
      .catch(() => {});
  }, []);

  const saveProfile = async () => {
    try {
      const r = await api.put("/auth/profile/update/", form);
      setUser(r.data.user);
      localStorage.setItem("userName", r.data.user.name);
      setEditMode(false);
      setMsg("✅ Profile updated!");
      setTimeout(() => setMsg(""), 3000);
    } catch (e) {
      setMsg(e.response?.data?.error || "Update failed");
    }
  };

  const changePassword = async () => {
    if (pwForm.new_password !== pwForm.confirm) {
      setPwMsg("New passwords do not match");
      return;
    }

    try {
      await api.post("/auth/profile/change-password/", {
        old_password: pwForm.old_password,
        new_password: pwForm.new_password,
      });

      setPwMsg("✅ Password changed successfully!");
      setPwForm({ old_password: "", new_password: "", confirm: "" });
      setTimeout(() => setPwMsg(""), 4000);
    } catch (e) {
      setPwMsg(e.response?.data?.error || "Failed to change password");
    }
  };

  if (error) {
    return (
      <Layout>
        <div className="panel-card">
          ⚠️ Failed to load profile. Please try logging out and back in.
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="panel-card">Loading profile...</div>
      </Layout>
    );
  }

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

 

  return (
    <Layout>
      <div className="section-title">
        <h2>My Profile</h2>
        <p>Manage your account details, trust score, and preferences.</p>
      </div>

      <div className="grid two top-space">
        <div className="panel-card">
          <div className="profile-hero">
            <div className="profile-avatar-lg">{initials}</div>

            <div>
              <h3>{user.name}</h3>

              <p
                className="user-role-badge"
                style={{ display: "inline-block", marginTop: 6 }}
              >
                {user.role}
              </p>

              <p className="profile-email">{user.email}</p>

          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "10px" }}>
  <span style={{ color: "#facc15", fontWeight: 700 }}>
    ⭐ {(ratingInfo.average_rating || 0).toFixed(1)}
  </span>
</div>
            </div>
          </div>

          <div className="profile-stats-row">
            <div className="profile-stat">
              <span className="stat-num">{stats.enrolled}</span>
              <span className="stat-label">Enrolled</span>
            </div>

            <div className="profile-stat">
              <span className="stat-num">{stats.favorites}</span>
              <span className="stat-label">Favorites</span>
            </div>

            <div className="profile-stat">
  <span
    className="stat-num"
    style={{ display: "flex", alignItems: "center", gap: "6px" }}
  >
   <span style={{ color: "#facc15" }}>⭐</span>
{(ratingInfo.average_rating || 0).toFixed(1)}
  </span>
  <span className="stat-label">Rating</span>
</div>
          </div>

          {!editMode ? (
            <>
              <p className="profile-bio">
                {user.bio || <em>No bio added yet.</em>}
              </p>

              {ratingInfo.recent_reviews?.length > 0 && (
                <div style={{ marginTop: 18 }}>
                  <h4 style={{ marginBottom: 10 }}>Recent Swap Reviews</h4>

                  <div className="reviews-list">
                    {ratingInfo.recent_reviews.map((review) => (
                      <div key={review.id} className="review-item">
                        <div className="review-header">
                          <strong>{review.from_user_name}</strong>
                          <span className="trust-pill">⭐ {review.rating}</span>
                        </div>

                        <p className="review-comment">
                          {review.comment || "No comment added."}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                className="primary-btn"
                style={{ marginTop: 16 }}
                onClick={() => setEditMode(true)}
              >
                Edit Profile
              </button>
            </>
          ) : (
            <div className="form-stack" style={{ marginTop: 16 }}>
              <label>Name</label>
              <input
                type="text"
                name="profile_name"
                autoComplete="off"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />

              <label>Bio</label>
              <textarea
                rows={3}
                name="profile_bio"
                autoComplete="off"
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Tell us about yourself..."
              />

              <div className="card-actions">
                <button className="primary-btn" onClick={saveProfile}>
                  Save
                </button>

                <button
                  className="ghost-btn"
                  onClick={() => setEditMode(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {msg && (
            <p className="toast-msg" style={{ marginTop: 10 }}>
              {msg}
            </p>
          )}
        </div>

        <div className="panel-card">
          <h3>Change Password</h3>

          <form
            className="form-stack"
            style={{ marginTop: 16 }}
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              changePassword();
            }}
          >
            <label>Current Password</label>
            <input
              type="password"
              name="current_user_password"
              placeholder="Current Password"
              autoComplete="new-password"
              value={pwForm.old_password}
              onChange={(e) =>
                setPwForm({ ...pwForm, old_password: e.target.value })
              }
            />

            <label>New Password</label>
            <input
              type="password"
              name="new_user_password"
              placeholder="New Password"
              autoComplete="new-password"
              value={pwForm.new_password}
              onChange={(e) =>
                setPwForm({ ...pwForm, new_password: e.target.value })
              }
            />

            <label>Confirm New Password</label>
            <input
              type="password"
              name="confirm_user_password"
              placeholder="Confirm New Password"
              autoComplete="new-password"
              value={pwForm.confirm}
              onChange={(e) =>
                setPwForm({ ...pwForm, confirm: e.target.value })
              }
            />

            <button type="submit" className="primary-btn">
              Update Password
            </button>
          </form>

          {pwMsg && (
            <p className="toast-msg" style={{ marginTop: 10 }}>
              {pwMsg}
            </p>
          )}
        </div>
      </div>
    </Layout>
  );
}