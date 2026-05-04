import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function MySkills() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: "", skill_type: "offer", level: "Beginner" });
  const [msg, setMsg] = useState("");

  const load = async () => {
    try { const r = await api.get('/my/skills/'); setItems(r.data || []); } catch {}
  };
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.post('/my/skills/', form);
      setForm({ name: "", skill_type: "offer", level: "Beginner" });
      setMsg('Skill saved');
      load();
    } catch (err) { setMsg(err.response?.data?.error || 'Unable to save skill'); }
  };

  const removeItem = async (id) => {
    await api.delete(`/my/skills/${id}/delete/`).catch(() => {});
    load();
  };

  const offers = items.filter((i) => i.skill_type === 'offer');
  const learns = items.filter((i) => i.skill_type === 'learn');

  return (
    <Layout>
      <div className="section-title"><h2>My Skills</h2><p>Add what you can teach and what you want to learn.</p></div>
      <div className="grid two top-space">
        <form className="panel-card form-card" onSubmit={save}>
          <h3>Add Skill</h3>
          {msg && <div className="toast-msg">{msg}</div>}
          <input value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} placeholder="e.g. React, Figma, Public Speaking" />
          <select value={form.skill_type} onChange={(e)=>setForm({...form,skill_type:e.target.value})}>
            <option value="offer">I can teach this</option>
            <option value="learn">I want to learn this</option>
          </select>
          <select value={form.level} onChange={(e)=>setForm({...form,level:e.target.value})}>
            <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
          </select>
          <button className="primary-btn">Save Skill</button>
        </form>
        <div className="panel-card">
          <h3>How matching works</h3>
          <p className="soft-text">If you add a skill under <strong>offer</strong> and another user adds that same skill under <strong>learn</strong>, both of you can be matched. The reverse side also checks what they can offer you.</p>
        </div>
      </div>
      <div className="grid two top-space">
        <div className="panel-card"><h3>Skills I Can Teach</h3>{offers.length ? offers.map(i => <div key={i.id} className="pill-row"><span>{i.name} · {i.level}</span><button className="small-danger-btn" onClick={()=>removeItem(i.id)}>Remove</button></div>) : <p className="empty-hint">No teaching skills added yet.</p>}</div>
        <div className="panel-card"><h3>Skills I Want To Learn</h3>{learns.length ? learns.map(i => <div key={i.id} className="pill-row"><span>{i.name} · {i.level}</span><button className="small-danger-btn" onClick={()=>removeItem(i.id)}>Remove</button></div>) : <p className="empty-hint">No learning goals added yet.</p>}</div>
      </div>
    </Layout>
  );
}
