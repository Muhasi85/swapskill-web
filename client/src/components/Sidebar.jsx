import { Link, useLocation } from "react-router-dom";

const links = [
  { to: "/dashboard", label: "Dashboard", icon: "DB" },
  { to: "/skills", label: "Explore Skills", icon: "EX" },
  { to: "/my-learning", label: "My Learning", icon: "LR" },
  { to: "/favorites", label: "Favorites", icon: "FV" },
  { to: "/messages", label: "Messages", icon: "MS" },
  { to: "/my-skills", label: "My Skills", icon: "SK" },
  { to: "/matches", label: "Recommended Matches", icon: "MT" },
  { to: "/swap-requests", label: "Swap Requests", icon: "RQ" },
  { to: "/active-swaps", label: "Active Swaps", icon: "AS" },
  { to: "/wallet", label: "Credits Wallet", icon: "CR" },
  { to: "/leaderboard", label: "Leaderboard", icon: "LB" },
  { to: "/mentor", label: "Mentor Dashboard", icon: "MN" },
  { to: "/add-skill", label: "Add Skill", icon: "+" },
  { to: "/profile", label: "Profile", icon: "PF" },
  { to: "/contact", label: "Contact", icon: "CT" },
];

export default function Sidebar({ isOpen = false, onClose }) {
  const { pathname } = useLocation();

  return (
    <aside className={`sidebar${isOpen ? " open" : ""}`}>
      <div className="brand-block">
        <p className="eyebrow">SwapXSkill</p>
        <h2>
          Learning
          <br />
          Workspace
        </h2>
        <button
          type="button"
          className="sidebar-close-btn"
          onClick={onClose}
          aria-label="Close sidebar"
        >
          x
        </button>
      </div>

      <nav className="sidebar-nav">
        {links.map(({ to, label, icon }) => (
          <Link
            key={to}
            to={to}
            title={label}
            className={
              pathname === to || pathname.startsWith(to + "/")
                ? "side-link active"
                : "side-link"
            }
            onClick={onClose}
          >
            <span className="side-icon">{icon}</span>
            <span className="side-link-label">{label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p className="sidebar-version">v2.0 Advanced</p>
      </div>
    </aside>
  );
}
