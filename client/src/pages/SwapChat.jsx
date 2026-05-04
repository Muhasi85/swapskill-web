import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Layout from "../components/Layout";
import api from "../services/api";

export default function SwapChat() {
  const { id } = useParams();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const userId = Number(localStorage.getItem('userId'));
  const bottomRef = useRef(null);

  const load = async () => {
    try { const r = await api.get(`/swap-chat/${id}/`); setMessages(r.data || []); } catch {}
  };
  useEffect(()=>{ load(); const t = setInterval(load, 5000); return ()=>clearInterval(t); }, [id]);
  useEffect(()=>{ bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async () => {
    if (!input.trim()) return;
    await api.post(`/swap-chat/${id}/`, { message: input.trim() }).catch(()=>{});
    setInput('');
    load();
  };

  return <Layout>
    <div className="section-title"><h2>Swap Chat</h2><p>Use this chat to coordinate your peer-to-peer skill exchange.</p></div>
    <div className="panel-card chat-container">
      <div className="chat-messages">
        {messages.map((m) => {
          const mine = m.sender_id === userId;
          return <div className={`chat-bubble-row${mine ? ' me' : ''}`} key={m.id}><div className={`chat-bubble${mine ? ' mine' : ''}`}><p className="chat-sender">{mine ? 'You' : m.sender_name}</p><p className="chat-text">{m.message}</p><p className="chat-time">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p></div></div>
        })}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input-row"><textarea className="chat-input" rows={2} value={input} onChange={(e)=>setInput(e.target.value)} placeholder="Type your message" /><button className="primary-btn" onClick={send}>Send</button></div>
    </div>
  </Layout>
}
