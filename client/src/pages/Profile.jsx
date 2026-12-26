import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../api/AuthContext';

export default function Profile() {
  const { username } = useParams();
  const { user: me } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('games');

  useEffect(() => {
    setLoading(true);
    api.user(username).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [username]);

  if (loading) return <div className="loading">Loading...</div>;
  if (!data) return <div className="empty">User not found.</div>;

  const u = data.user;
  const initial = (u.display_name || u.username).charAt(0).toUpperCase();

  return (
    <>
      <div className="card" style={{marginBottom:16}}>
        <div className="profile-header">
          <div className="avatar-circle">{initial}</div>
          <div style={{flex:1}}>
            <h1 style={{margin:0}}>{u.display_name || u.username}</h1>
            <div style={{color:'#888'}}>@{u.username}</div>
            <p style={{margin:'8px 0 0'}}>{u.bio || 'No bio yet.'}</p>
          </div>
          <div className="stat"><div className="num">{u.robux}</div><div className="lbl">Robux</div></div>
          <div className="stat"><div className="num">{data.games.length}</div><div className="lbl">Games</div></div>
          <div className="stat"><div className="num">{data.inventory.length}</div><div className="lbl">Items</div></div>
        </div>
        {me && me.username === u.username && (
          <div style={{marginTop:12}}><Link to="/settings" className="btn btn-secondary">Edit Profile</Link></div>
        )}
      </div>

      <div className="tabs">
        <a className={'tab ' + (tab === 'games' ? 'active' : '')} onClick={() => setTab('games')}>Games</a>
        <a className={'tab ' + (tab === 'items' ? 'active' : '')} onClick={() => setTab('items')}>Inventory</a>
      </div>

      {tab === 'games' && (
        data.games.length === 0 ? <div className="empty">No games.</div> :
        <div className="grid grid-4">
          {data.games.map(g => (
            <Link to={'/games/' + g.id} key={g.id} className="game-card">
              <img className="thumb" src={g.thumbnail || 'https://placehold.co/320x180?text=Game'} alt={g.name} />
              <div className="info"><div className="name">{g.name}</div><div className="meta">{g.visits} visits</div></div>
            </Link>
          ))}
        </div>
      )}

      {tab === 'items' && (
        data.inventory.length === 0 ? <div className="empty">No items.</div> :
        <div className="grid grid-4">
          {data.inventory.map(it => (
            <div className="catalog-card" key={it.id}>
              <img className="thumb" src={it.thumbnail || 'https://placehold.co/200x200?text=Item'} alt={it.name} />
              <div className="info"><div className="name">{it.name}</div><div className="meta">{it.type}</div></div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
