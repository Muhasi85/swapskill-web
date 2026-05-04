import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import AIChatPopup from "./AIChatPopup";

export default function Layout({ children }) {
  const [showAI, setShowAI] = useState(false);
  const [aiGlow, setAiGlow] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openAI = () => {
    setShowAI(true);
    setAiGlow(false);
  };

  return (
    <div className={`app-layout${sidebarOpen ? " sidebar-open" : ""}`}>
      <button
        type="button"
        className="menu-toggle-btn"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open sidebar"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {sidebarOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      <div className="content-shell">
        <Topbar onOpenAI={openAI} aiGlow={aiGlow} />
        <div className="page-content">{children}</div>
      </div>

      {showAI && <AIChatPopup onClose={() => setShowAI(false)} />}
    </div>
  );
}
