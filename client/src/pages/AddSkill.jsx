import { useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";
import { useNavigate } from "react-router-dom";

const CATEGORIES = ["Development","Design","Communication","Career","Data","Marketing","Business","Finance","Health","Other"];
const LEVELS = ["Beginner","Intermediate","Advanced"];

export default function AddSkill() {
  const [form, setForm] = useState({ title:"", category:"", level:"", description:"", mentor_name:"", thumbnail_url:"", tags:"" });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (!form.title || !form.category || !form.level || !form.description) {
      setMessage("Please fill in all required fields.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/skills/", form);
      setMessage("✅ Skill created successfully!");
      setTimeout(() => navigate("/mentor"), 1500);
    } catch (e) {
      setMessage(e.response?.data?.error || "Failed to create skill");
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <Layout>
      <div className="section-title">
        <h2>Add New Skill</h2>
        <p>Create a structured learning path for your learners.</p>
      </div>

      <div className="panel-card" style={{ maxWidth: 700 }}>
        <div className="form-stack">
          <label>Skill Title *</label>
          <input placeholder="e.g. React for Beginners" value={form.title} onChange={set("title")} />

          <div className="grid two" style={{ gap: 16 }}>
            <div>
              <label>Category *</label>
              <select value={form.category} onChange={set("category")}>
                <option value="">Select category</option>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label>Level *</label>
              <select value={form.level} onChange={set("level")}>
                <option value="">Select level</option>
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>

          <label>Description *</label>
          <textarea rows={4} placeholder="What will learners gain from this skill?" value={form.description} onChange={set("description")} />

          <label>Mentor Name (optional)</label>
          <input placeholder="Displayed on skill card" value={form.mentor_name} onChange={set("mentor_name")} />

          <label>Thumbnail URL (optional)</label>
          <input placeholder="https://example.com/image.jpg" value={form.thumbnail_url} onChange={set("thumbnail_url")} />

          <label>Tags (comma-separated, optional)</label>
          <input placeholder="e.g. React, JavaScript, Frontend" value={form.tags} onChange={set("tags")} />

          {message && <div className="toast-msg">{message}</div>}

          <div className="card-actions">
            <button className="primary-btn" onClick={handleSubmit} disabled={loading}>
              {loading ? "Creating..." : "Create Skill"}
            </button>
            <button className="ghost-btn" onClick={() => navigate("/mentor")}>Cancel</button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
