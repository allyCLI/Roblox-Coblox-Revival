import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

export default function Home() {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.games({ sort: 'visits' }).then(d => setGames(d.games)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="banner">
        <h1>Welcome to Coblox</h1>
        <p>Create, play, and share. Self-hosted Coblox server.</p>
      </div>
      <h2 className="page-title">Popular Games</h2>
      {loading && <div className="loading">Loading...</div>}
      {!loading && games.length === 0 && <div className="empty">No games yet. Be the first to create one.</div>}
      <div className="grid grid-4">
        {games.map(g => (
          <Link to={'/games/' + g.id} key={g.id} className="game-card">
            <img className="thumb" src={g.thumbnail || 'https://placehold.co/320x180?text=Game'} alt={g.name} />
            <div className="info">
              <div className="name">{g.name}</div>
              <div className="meta">by {g.owner} · {g.visits} visits</div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
