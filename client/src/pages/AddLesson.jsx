import { useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";
import { useNavigate, useParams } from "react-router-dom";

export default function AddLesson() {
  const { skillId } = useParams();
  const [form, setForm] = useState({ title:"", description:"", video_url:"", order:"", duration_minutes:"" });
  const [videoFile, setVideoFile] = useState(null);
  const [pdfFile, setPdfFile] = useState(null);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (!form.title || !form.description) { setMessage("Title and description are required"); return; }
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => v && fd.append(k, v));
    if (videoFile) fd.append("video_file", videoFile);
    if (pdfFile) fd.append("pdf_file", pdfFile);
    try {
      await api.post(`/skills/${skillId}/lessons/add/`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      setMessage("✅ Lesson added!");
      setTimeout(() => navigate("/mentor"), 1500);
    } catch (e) {
      setMessage(e.response?.data?.error || "Failed to add lesson");
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <Layout>
      <div className="section-title"><h2>Add Lesson</h2><p>Add a new lesson to your skill (Skill ID: {skillId})</p></div>
      <div className="panel-card" style={{ maxWidth: 700 }}>
        <div className="form-stack">
          <label>Lesson Title *</label>
          <input placeholder="e.g. Introduction to Hooks" value={form.title} onChange={set("title")} />
          <label>Description *</label>
          <textarea rows={3} placeholder="What will learners learn?" value={form.description} onChange={set("description")} />
          <div className="grid two" style={{ gap: 16 }}>
            <div>
              <label>Order</label>
              <input type="number" placeholder="e.g. 1" value={form.order} onChange={set("order")} />
            </div>
            <div>
              <label>Duration (minutes)</label>
              <input type="number" placeholder="e.g. 15" value={form.duration_minutes} onChange={set("duration_minutes")} />
            </div>
          </div>
          <label>Video URL (YouTube/other)</label>
          <input placeholder="https://youtube.com/watch?v=..." value={form.video_url} onChange={set("video_url")} />
          <label>Upload Video File (optional)</label>
          <input type="file" accept="video/*" style={{ color: "white" }} onChange={(e) => setVideoFile(e.target.files[0])} />
          <label>Upload PDF Resource (optional)</label>
          <input type="file" accept=".pdf" style={{ color: "white" }} onChange={(e) => setPdfFile(e.target.files[0])} />
          {message && <div className="toast-msg">{message}</div>}
          <div className="card-actions">
            <button className="primary-btn" onClick={handleSubmit}>Add Lesson</button>
            <button className="ghost-btn" onClick={() => navigate("/mentor")}>Cancel</button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
