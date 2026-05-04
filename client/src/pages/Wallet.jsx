import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function Wallet() {
  const [wallet, setWallet] = useState({ balance: 0, transactions: [] });
  useEffect(()=>{ api.get('/wallet/').then(r=>setWallet(r.data)).catch(()=>{}); }, []);
  return <Layout>
    <div className="section-title"><h2>Credits Wallet</h2><p>Earn credits when you teach and spend them when your swap requests are accepted.</p></div>
    <div className="grid two top-space">
      <div className="panel-card"><h3>Current Balance</h3><div className="wallet-balance">{wallet.balance}</div><p className="soft-text">Every new user starts with 5 welcome credits.</p></div>
      <div className="panel-card"><h3>Recent Transactions</h3>{wallet.transactions.length ? wallet.transactions.map(t => <div className="txn-row" key={t.id}><span>{t.note}</span><strong className={t.points >= 0 ? 'positive' : 'negative'}>{t.points > 0 ? '+' : ''}{t.points}</strong></div>) : <p className="empty-hint">No transactions yet.</p>}</div>
    </div>
  </Layout>
}
