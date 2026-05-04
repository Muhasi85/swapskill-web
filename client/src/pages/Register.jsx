import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "learner",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.password) {
      setError("All fields are required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const r = await api.post("/auth/register/", form);

      localStorage.setItem("accessToken", r.data.tokens.access);
      localStorage.setItem("refreshToken", r.data.tokens.refresh);
      localStorage.setItem("userName", r.data.user.name);
      localStorage.setItem("userEmail", r.data.user.email);
      localStorage.setItem("userRole", r.data.user.role);
      localStorage.setItem("userId", r.data.user.id);

      navigate("/dashboard");
    } catch (e) {
      setError(e.response?.data?.error || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page premium-auth-page">
      <div className="auth-glow auth-glow-one"></div>
      <div className="auth-glow auth-glow-two"></div>

      <div className="auth-card glass-auth-card">
        <div className="auth-brand">
          <div className="auth-brand-badge">Skill Exchange</div>
          <h1>Create Account</h1>
          <p>Start learning, teaching, and connecting with the community.</p>
        </div>

        <form
          className="auth-form"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <div className="floating-field">
            <input
              id="register-name"
              type="text"
              name="user_name"
              placeholder=" "
              autoComplete="off"
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />
            <label htmlFor="register-name">Full name</label>
          </div>

          <div className="floating-field">
            <input
              id="register-email"
              type="email"
              name="user_email"
              placeholder=" "
              autoComplete="off"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
            />
            <label htmlFor="register-email">Email address</label>
          </div>

          <div className="floating-field">
            <input
              id="register-password"
              type="password"
              name="user_password"
              placeholder=" "
              autoComplete="new-password"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
            />
            <label htmlFor="register-password">Password</label>
          </div>

          <div className="floating-field select-field">
            <select
              id="register-role"
              value={form.role}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value })
              }
            >
              <option value="learner">Learner</option>
              <option value="mentor">Mentor</option>
            </select>
            <label htmlFor="register-role">Role</label>
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button
            type="submit"
            className="primary-btn full-btn auth-main-btn"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </form>
      </div>
    </div>
  );
}