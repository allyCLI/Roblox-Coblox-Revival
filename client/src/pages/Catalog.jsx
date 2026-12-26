import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../api/AuthContext';

const TYPES = ['all', 'hat', 'shirt', 'pants', 'face', 'back', 'shoes'];

export default function Catalog() {
  const { user } = useAuth();
  const [type, setType] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setLoading(true);
    api.catalog(type === 'all' ? {} : { type }).then(d => setItems(d.items)).catch(() => {}).finally(() => setLoading(false));
  }, [type]);

  const buy = async (id) => {
    setMsg('');
    try { await api.buyItem(id); setMsg('Purchased!'); }
    catch (e) { setMsg(e.message); }
  };

  return (
    <>
      <h1 className="page-title">Avatar Shop</h1>
      <div style={{display:'flex', gap:8, marginBottom:16, flexWrap:'wrap'}}>
        {TYPES.map(t => (
          <button key={t} className={'btn ' + (type === t ? 'btn-primary' : 'btn-secondary')} onClick={() => setType(t)}>{t}</button>
        ))}
      </div>
      {msg && <div className="success" style={{marginBottom:12}}>{msg}</div>}
      {loading && <div className="loading">Loading...</div>}
      <div className="grid grid-4">
        {items.map(it => (
          <div className="catalog-card" key={it.id}>
            <img className="thumb" src={it.thumbnail || 'https://placehold.co/200x200?text=Item'} alt={it.name} />
            <div className="info">
              <div className="name">{it.name}</div>
              <div className="meta">{it.type}</div>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:8}}>
                <span className="price">{it.price} R$</span>
                {user ? <button className="btn btn-primary" onClick={() => buy(it.id)}>Buy</button> : <span style={{fontSize:12,color:'#888'}}>Login to buy</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
