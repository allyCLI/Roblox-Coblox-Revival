import React, { useState } from 'react';
import { useAuth } from '../api/AuthContext';
import api from '../api/client';

export default function Settings() {
  const { user, refresh } = useAuth();
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [msg, setMsg] = useState('');

  const save = async (e) => {
    e.preventDefault();
    try { await api.updateMe({ display_name: displayName, bio }); await refresh(); setMsg('Saved.'); }
    catch (e) { setMsg(e.message); }
  };

  return (
    <>
      <h1 className="page-title">Settings</h1>
      <div className="card" style={{maxWidth:480}}>
        <form className="form" onSubmit={save}>
          <label>Display Name</label>
          <input value={displayName} onChange={e => setDisplayName(e.target.value)} />
          <label>Bio</label>
          <textarea value={bio} onChange={e => setBio(e.target.value)} />
          <button className="btn btn-primary">Save</button>
          {msg && <div className="success">{msg}</div>}
        </form>
      </div>
    </>
  );
}
