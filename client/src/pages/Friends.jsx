import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../api/AuthContext';

export default function Friends() {
  const { user } = useAuth();
  const [friends, setFriends] = useState([]);
  const [pending, setPending] = useState([]);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    try {
      const f = await api.friends(); setFriends(f.friends || []);
      const p = await api.pendingFriends(); setPending(p.pending || []);
    } catch (e) {}
  };

  useEffect(() => { if (user) load(); }, [user]);

  const request = async (e) => {
    e.preventDefault(); setMsg('');
    try { await api.addFriend(name); setMsg('Request sent.'); setName(''); }
    catch (e) { setMsg(e.message); }
  };

  const accept = async (id) => {
    try { await api.acceptFriend(id); await load(); } catch (e) { setMsg(e.message); }
  };

  if (!user) return <div className="card"><p>Please log in.</p></div>;

  return (
    <>
      <h1 className="page-title">Friends</h1>
      <div className="card" style={{marginBottom:16}}>
        <form onSubmit={request} style={{display:'flex', gap:8}}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Username" style={{flex:1, padding:'8px 12px', border:'1px solid #ddd', borderRadius:8}} />
          <button className="btn btn-primary">Add Friend</button>
        </form>
        {msg && <div className="success" style={{marginTop:8}}>{msg}</div>}
      </div>
      {pending.length > 0 && (
        <div className="card" style={{marginBottom:16}}>
          <h3>Pending Requests</h3>
          {pending.map(p => (
            <div key={p.id} style={{display:'flex', justifyContent:'space-between', padding:'8px 0', borderBottom:'1px solid #eee'}}>
              <span>{p.username}</span>
              <button className="btn btn-primary" onClick={() => accept(p.id)}>Accept</button>
            </div>
          ))}
        </div>
      )}
      <div className="grid grid-4">
        {friends.map(f => (
          <div className="card" key={f.id} style={{textAlign:'center'}}>
            <div className="avatar-circle" style={{margin:'0 auto 8px'}}>{(f.display_name || f.username).charAt(0).toUpperCase()}</div>
            <div style={{fontWeight:700}}>{f.display_name || f.username}</div>
            <div style={{color:'#888', fontSize:12}}>@{f.username}</div>
          </div>
        ))}
      </div>
      {friends.length === 0 && <div className="empty">No friends yet.</div>}
    </>
  );
}
