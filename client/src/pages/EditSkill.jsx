import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";
import { useNavigate, useParams } from "react-router-dom";

const CATEGORIES = ["Development","Design","Communication","Career","Data","Marketing","Business","Finance","Health","Other"];
const LEVELS = ["Beginner","Intermediate","Advanced"];

export default function EditSkill() {
  const { id } = useParams();
  const [form, setForm] = useState({ title:"", category:"", level:"", description:"", mentor_name:"", thumbnail_url:"", tags:"" });
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.get(`/skills/${id}/`).then((r) => {
      const s = r.data;
      setForm({ title: s.title, category: s.category, level: s.level, description: s.description, mentor_name: s.mentor_name, thumbnail_url: s.thumbnail_url || "", tags: (s.tags || []).join(", ") });
    }).catch(() => {});
  }, [id]);

  const handleSubmit = async () => {
    try {
      await api.put(`/skills/${id}/`, form);
      setMessage("✅ Skill updated!");
      setTimeout(() => navigate("/mentor"), 1500);
    } catch (e) {
      setMessage(e.response?.data?.error || "Update failed");
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <Layout>
      <div className="section-title"><h2>Edit Skill</h2></div>
      <div className="panel-card" style={{ maxWidth: 700 }}>
        <div className="form-stack">
          <label>Title</label>
          <input value={form.title} onChange={set("title")} />
          <div className="grid two" style={{ gap: 16 }}>
            <div>
              <label>Category</label>
              <select value={form.category} onChange={set("category")}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label>Level</label>
              <select value={form.level} onChange={set("level")}>
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>
          <label>Description</label>
          <textarea rows={4} value={form.description} onChange={set("description")} />
          <label>Mentor Name</label>
          <input value={form.mentor_name} onChange={set("mentor_name")} />
          <label>Thumbnail URL</label>
          <input value={form.thumbnail_url} onChange={set("thumbnail_url")} />
          <label>Tags (comma-separated)</label>
          <input value={form.tags} onChange={set("tags")} />
          {message && <div className="toast-msg">{message}</div>}
          <div className="card-actions">
            <button className="primary-btn" onClick={handleSubmit}>Save Changes</button>
            <button className="ghost-btn" onClick={() => navigate("/mentor")}>Cancel</button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
