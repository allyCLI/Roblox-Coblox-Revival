import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/client';

export default function Games() {
  const [sp] = useSearchParams();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const q = sp.get('q') || '';
  const sort = sp.get('sort') || 'visits';

  useEffect(() => {
    setLoading(true);
    api.games({ q, sort }).then(d => setGames(d.games)).catch(() => {}).finally(() => setLoading(false));
  }, [q, sort]);

  return (
    <>
      <h1 className="page-title">Discover</h1>
      <div style={{display:'flex', gap:8, marginBottom:16}}>
        {['visits','new','likes'].map(s => (
          <Link key={s} to={'/games?sort=' + s + (q ? '&q=' + encodeURIComponent(q) : '')} className={'tab ' + (sort === s ? 'active' : '')}>{s}</Link>
        ))}
      </div>
      {loading && <div className="loading">Loading...</div>}
      {!loading && games.length === 0 && <div className="empty">No games found.</div>}
      <div className="grid grid-4">
        {games.map(g => (
          <Link to={'/games/' + g.id} key={g.id} className="game-card">
            <img className="thumb" src={g.thumbnail || 'https://placehold.co/320x180?text=Game'} alt={g.name} />
            <div className="info">
              <div className="name">{g.name}</div>
              <div className="meta">by {g.owner} · {g.visits} visits · {g.likes} likes</div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
