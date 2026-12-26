import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../api/AuthContext';

export default function CreateGame() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) return <div className="card"><p>Please <a href="/login">log in</a> to create a game.</p></div>;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const d = await api.createGame({ name, description, thumbnail });
      nav('/games/' + d.game.id);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <>
      <h1 className="page-title">Create a Game</h1>
      <div className="card">
        <form className="form" onSubmit={submit}>
          <label>Name</label>
          <input value={name} onChange={e => setName(e.target.value)} required />
          <label>Description</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} />
          <label>Thumbnail URL</label>
          <input value={thumbnail} onChange={e => setThumbnail(e.target.value)} placeholder="https://..." />
          {err && <div className="error">{err}</div>}
          <button className="btn btn-primary" disabled={busy}>{busy ? '...' : 'Create'}</button>
        </form>
      </div>
    </>
  );
}
