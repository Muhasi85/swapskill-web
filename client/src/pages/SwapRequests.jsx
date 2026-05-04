import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function SwapRequests() {
  const [requests, setRequests] = useState([]);
  const [msg, setMsg] = useState("");
  const me = Number(localStorage.getItem('userId'));

  const load = async () => {
    try { const r = await api.get('/swap-requests/'); setRequests(r.data || []); } catch {}
  };
  useEffect(()=>{ load(); }, []);

  const act = async (id, action) => {
    try {
      await api.post(`/swap-requests/${id}/respond/`, { action });
      setMsg(`Request ${action}ed successfully`);
      load();
    } catch (err) { setMsg(err.response?.data?.error || 'Unable to update request'); }
  };

  const incoming = requests.filter(r => r.to_user.id === me);
  const outgoing = requests.filter(r => r.from_user.id === me);

  return <Layout>
    <div className="section-title"><h2>Swap Requests</h2><p>Handle incoming requests and track the ones you sent.</p></div>
    {msg && <div className="toast-msg">{msg}</div>}
    <div className="grid two top-space">
      <div className="panel-card"><h3>Incoming Requests</h3>{incoming.length ? incoming.map(r => <div className="swap-request-card" key={r.id}><strong>{r.from_user.name}</strong><p>Wants to learn <strong>{r.requested_skill}</strong> and can teach <strong>{r.offered_skill}</strong>.</p><p className="soft-text">{r.message || 'No message added.'}</p><p>Status: <span className={`status-pill ${r.status}`}>{r.status}</span></p>{r.status==='pending' && <div className="card-actions"><button className="primary-btn" onClick={()=>act(r.id,'accept')}>Accept</button><button className="danger-btn" onClick={()=>act(r.id,'reject')}>Reject</button></div>}</div>) : <p className="empty-hint">No incoming requests.</p>}</div>
      <div className="panel-card"><h3>Sent Requests</h3>{outgoing.length ? outgoing.map(r => <div className="swap-request-card" key={r.id}><strong>To: {r.to_user.name}</strong><p>You offered <strong>{r.offered_skill}</strong> and requested <strong>{r.requested_skill}</strong>.</p><p>Status: <span className={`status-pill ${r.status}`}>{r.status}</span></p></div>) : <p className="empty-hint">You have not sent any requests yet.</p>}</div>
    </div>
  </Layout>
}
