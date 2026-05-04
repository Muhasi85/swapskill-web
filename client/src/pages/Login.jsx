import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import signinBoyVideo from "../assets/signin-boy.webm";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const videoRef = useRef(null);
  const navigate = useNavigate();

  const playCharacterVideo = () => {
    videoRef.current?.play().catch(() => {});
  };

  const handleSubmit = async () => {
    if (!form.email || !form.password) {
      setError("All fields are required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const r = await api.post("/auth/login/", form);

      localStorage.setItem("accessToken", r.data.tokens.access);
      localStorage.setItem("refreshToken", r.data.tokens.refresh);
      localStorage.setItem("userName", r.data.user.name);
      localStorage.setItem("userEmail", r.data.user.email);
      localStorage.setItem("userRole", r.data.user.role);
      localStorage.setItem("userId", r.data.user.id);

      navigate("/dashboard");
    } catch (e) {
      setError(e.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page premium-auth-page" onPointerDown={playCharacterVideo}>
      <div className="auth-glow auth-glow-one"></div>
      <div className="auth-glow auth-glow-two"></div>

      <div className="auth-split-shell">
        <div className="auth-video-panel" aria-hidden="true">
          <video
            ref={videoRef}
            className="auth-character-video"
            src={signinBoyVideo}
            autoPlay
            loop
            playsInline
          />
        </div>

        <div className="auth-card glass-auth-card">
          <div className="auth-brand">
            <div className="auth-brand-badge">Skill Exchange</div>
            <h1>Welcome Back</h1>
            <p>Sign in to continue your learning and mentoring journey.</p>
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
                id="login-email"
                type="email"
                name="user_email"
                placeholder=" "
                autoComplete="off"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
              />
              <label htmlFor="login-email">Email address</label>
            </div>

            <div className="floating-field">
              <input
                id="login-password"
                type="password"
                name="user_password"
                placeholder=" "
                autoComplete="new-password"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />
              <label htmlFor="login-password">Password</label>
            </div>

            {error && <p className="auth-error">{error}</p>}

            <button
              type="submit"
              className="primary-btn full-btn auth-main-btn"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login"}
            </button>

            <p className="auth-switch">
              Don&apos;t have an account? <Link to="/register">Register</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
