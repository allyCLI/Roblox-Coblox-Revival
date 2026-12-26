import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../api/AuthContext';

export default function GameDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [game, setGame] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.game(id).then(d => setGame(d.game)).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const like = async () => {
    if (!user) return;
    await api.likeGame(id);
    setGame(g => ({ ...g, likes: g.likes + 1 }));
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!game) return <div className="empty">Game not found.</div>;

  return (
    <>
      <h1 className="page-title">{game.name}</h1>
      <img src={game.thumbnail || 'https://placehold.co/800x450?text=Game'} alt={game.name} style={{width:'100%', maxWidth:800, borderRadius:12, marginBottom:16}} />
      <div className="card" style={{marginBottom:16}}>
        <p>{game.description || 'No description.'}</p>
        <div className="meta" style={{marginTop:8}}>by <Link to={'/users/' + game.owner}>{game.owner}</Link> · {game.visits} visits · {game.likes} likes</div>
        <div style={{marginTop:12, display:'flex', gap:8}}>
          <a className="btn btn-primary" href={'roblox://experiences/start?placeId=' + game.id}>Play</a>
          <button className="btn btn-secondary" onClick={like}>Like</button>
        </div>
        <p style={{fontSize:12, color:'#888', marginTop:8}}>Play launches the RB client pointed at this server's place file.</p>
      </div>
    </>
  );
}
