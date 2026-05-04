import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

const EMPTY = { name: "", email: "", password: "", role: "learner", bio: "" };

export default function UsersCrud() {
  const [users, setUsers]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [modal, setModal]       = useState(null); // null | "create" | "edit"
  const [form, setForm]         = useState(EMPTY);
  const [editId, setEditId]     = useState(null);
  const [msg, setMsg]           = useState("");
  const [search, setSearch]     = useState("");

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(""), 3500); };

  const load = () => {
    setLoading(true);
    api.get("/auth/users/").then(r => setUsers(r.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openCreate = () => { setForm(EMPTY); setEditId(null); setModal("create"); };
  const openEdit   = (u) => { setForm({ name: u.name, email: u.email, password: "", role: u.role, bio: u.bio }); setEditId(u.id); setModal("edit"); };
  const closeModal = () => { setModal(null); setForm(EMPTY); setEditId(null); };

  const handleSave = async () => {
    try {
      if (modal === "create") {
        await api.post("/auth/users/create/", form);
        flash("✅ User created successfully!");
      } else {
        const payload = { name: form.name, email: form.email, role: form.role, bio: form.bio };
        await api.put(`/auth/users/${editId}/`, payload);
        flash("✅ User updated successfully!");
      }
      closeModal(); load();
    } catch (e) { flash("❌ " + (e.response?.data?.error || "Operation failed")); }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/auth/users/${id}/`);
      flash("🗑️ User deleted.");
      load();
    } catch (e) { flash("❌ " + (e.response?.data?.error || "Delete failed")); }
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="section-title">
        <h2>User Management</h2>
        <p>Create, read, update, and delete platform users.</p>
      </div>

      {msg && <p className="toast-msg top-space">{msg}</p>}

      <div className="toolbar-row top-space">
        <input
          className="toolbar-input"
          placeholder="Search users by name, email or role…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button className="primary-btn" onClick={openCreate}>+ Add User</button>
      </div>

      <div className="panel-card" style={{ marginTop: 16 }}>
        {loading ? (
          <p style={{ color: "var(--text-soft)" }}>Loading users…</p>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><h3>No users found</h3><p className="empty-hint">Try a different search or add a new user.</p></div>
        ) : (
          <div className="crud-table-wrap">
            <table className="crud-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Bio</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.id}>
                    <td style={{ color: "var(--text-soft)" }}>{u.id}</td>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td style={{ color: "var(--text-soft)" }}>{u.email}</td>
                    <td><span className={u.role === "mentor" ? "badge-mentor" : "badge-learner"}>{u.role}</span></td>
                    <td style={{ color: "var(--text-soft)", maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.bio || "—"}</td>
                    <td>
                      <button className="icon-btn" title="Edit" onClick={() => openEdit(u)}>✏️</button>
                      <button className="icon-btn del" title="Delete" onClick={() => handleDelete(u.id, u.name)}>🗑️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p style={{ color: "var(--text-soft)", fontSize: "0.82rem", marginTop: 10 }}>
        Showing {filtered.length} of {users.length} users
      </p>

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <h3>{modal === "create" ? "➕ Add New User" : "✏️ Edit User"}</h3>
            <div className="form-stack">
              <label>Full Name</label>
              <input placeholder="Full name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              <label>Email Address</label>
              <input type="email" placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              {modal === "create" && (
                <>
                  <label>Password</label>
                  <input type="password" placeholder="Min 6 characters" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
                </>
              )}
              <label>Role</label>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                <option value="learner">Learner</option>
                <option value="mentor">Mentor</option>
              </select>
              <label>Bio</label>
              <textarea rows={3} placeholder="Short bio (optional)" value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="primary-btn" onClick={handleSave}>{modal === "create" ? "Create User" : "Save Changes"}</button>
              <button className="ghost-btn" onClick={closeModal}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
