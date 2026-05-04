import { useNavigate, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import aiIcon from "../assets/ai-icon.png";

export default function Topbar({ onOpenAI, aiGlow }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSug, setShowSug] = useState(false);

  const notifRef = useRef(null);
  const searchRef = useRef(null);

  const name = localStorage.getItem("userName") || "User";
  const role = localStorage.getItem("userRole") || "learner";

  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const unread = notifs.filter((n) => !n.is_read).length;

  useEffect(() => {
    api
      .get("/notifications/")
      .then((r) => setNotifs(r.data))
      .catch(() => {});
  }, [location.pathname]);

  useEffect(() => {
    const delay = setTimeout(async () => {
      if (query.length >= 2) {
        try {
          const r = await api.get("/search/suggestions/", {
            params: { q: query },
          });
          setSuggestions(r.data);
          setShowSug(true);
        } catch {
          setSuggestions([]);
        }
      } else {
        setSuggestions([]);
        setShowSug(false);
      }
    }, 300);

    return () => clearTimeout(delay);
  }, [query]);

  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifs(false);
      }

      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSug(false);
      }
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const markRead = async () => {
    await api.post("/notifications/read/").catch(() => {});
    setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter" && query.trim()) {
      e.preventDefault();
      navigate(`/skills?search=${encodeURIComponent(query.trim())}`);
      setShowSug(false);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1 className="topbar-title">SwapXSkill</h1>
        <p className="topbar-subtitle">Learn, grow, and connect with mentors.</p>
      </div>

      <div className="topbar-right">
        <div className="search-shell" ref={searchRef}>
          <span className="search-icon">⌕</span>

          <form
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();

              if (query.trim()) {
                navigate(`/skills?search=${encodeURIComponent(query.trim())}`);
                setShowSug(false);
              }
            }}
          >
            <input
              type="text"
              name="fake_username"
              autoComplete="username"
              style={{ display: "none" }}
              tabIndex={-1}
            />

            <input
              type="password"
              name="fake_password"
              autoComplete="current-password"
              style={{ display: "none" }}
              tabIndex={-1}
            />

            <input
              type="text"
              name="search_unique_app_input"
              className="topbar-search"
              placeholder="Search skills..."
              value={query}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              onFocus={() => suggestions.length && setShowSug(true)}
            />
          </form>

          {showSug && suggestions.length > 0 && (
            <div className="search-dropdown">
              {suggestions.map((s) => (
                <div
                  key={s.id}
                  className="search-suggestion"
                  onClick={() => {
                    navigate(`/skills/${s.id}`);
                    setShowSug(false);
                    setQuery("");
                  }}
                >
                  <span className="sug-title">{s.title}</span>
                  <span className="sug-cat">{s.category}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className={`ai-topbar-btn ${aiGlow ? "ai-glow" : ""}`}
          onClick={onOpenAI}
          title="Ask AI"
        >
          <img src={aiIcon} alt="AI Assistant" className="ai-icon-img" />
        </button>

        <div className="notif-wrapper" ref={notifRef}>
          <button
            className="notif-btn"
            onClick={() => {
              setShowNotifs(!showNotifs);
              if (!showNotifs && unread > 0) markRead();
            }}
          >
            🔔
            {unread > 0 && <span className="notif-badge">{unread}</span>}
          </button>

          {showNotifs && (
            <div className="notif-panel">
              <div className="notif-header">
                <span>Notifications</span>

                {unread > 0 && (
                  <button className="notif-mark-btn" onClick={markRead}>
                    Mark all read
                  </button>
                )}
              </div>

              {notifs.length === 0 ? (
                <div className="notif-empty">No notifications yet</div>
              ) : (
                notifs.slice(0, 8).map((n) => (
                  <div
                    key={n.id}
                    className={`notif-item${n.is_read ? "" : " unread"}`}
                  >
                    <span className={`notif-type-dot ${n.type}`}></span>

                    <div>
                      <p className="notif-title">{n.title}</p>
                      <p className="notif-msg">{n.message}</p>
                      <p className="notif-time">
                        {new Date(n.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <div
          className="user-avatar-pill"
          onClick={() => navigate("/profile")}
          title="Profile"
        >
          <div className="user-avatar">{initials}</div>

          <div>
            <div className="user-name-small">{name}</div>
            <div className="user-role-badge">{role}</div>
          </div>
        </div>

        <button className="danger-btn logout-corner-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}