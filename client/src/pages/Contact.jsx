import { useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [msg, setMsg] = useState("");

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.message) { setMsg("All fields are required"); return; }
    try {
      await api.post("/contact/", form);
      setMsg("✅ Message sent! We'll get back to you soon.");
      setForm({ name: "", email: "", message: "" });
    } catch { setMsg("Failed to send. Please try again."); }
  };

  return (
    <Layout>
      <div className="section-title"><h2>Contact Us</h2><p>Have a question or feedback? We'd love to hear from you.</p></div>
      <div className="panel-card" style={{ maxWidth: 600 }}>
        <div className="form-stack">
          <label>Your Name</label>
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Doe" />
          <label>Email Address</label>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="john@example.com" />
          <label>Message</label>
          <textarea rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Write your message here..." />
          {msg && <div className="toast-msg">{msg}</div>}
          <button className="primary-btn" onClick={handleSubmit}>Send Message</button>
        </div>
      </div>
    </Layout>
  );
}
