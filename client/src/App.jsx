import React from 'react';
import { Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './api/AuthContext';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Profile from './pages/Profile.jsx';
import GameDetail from './pages/GameDetail.jsx';
import Games from './pages/Games.jsx';
import Catalog from './pages/Catalog.jsx';
import CreateGame from './pages/CreateGame.jsx';
import Settings from './pages/Settings.jsx';
import Friends from './pages/Friends.jsx';

function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  return (
    <nav className="navbar">
      <Link to="/" className="logo">RB<span>Revival</span></Link>
      <div className="search"><input placeholder="Search" onKeyDown={e => { if (e.key === 'Enter') nav('/games?q=' + encodeURIComponent(e.target.value)); }} /></div>
      <div className="links">
        <Link to="/">Home</Link>
        <Link to="/games">Discover</Link>
        <Link to="/catalog">Avatar Shop</Link>
        <Link to="/create">Create</Link>
        <Link to="/friends">Friends</Link>
      </div>
      <div className="user">
        {user ? (
          <>
            <Link to={'/users/' + user.username}>{user.username}</Link>
            <span style={{color:'#888'}}>{user.robux} R$</span>
            <button className="btn btn-ghost" onClick={() => { logout(); nav('/'); }}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login" className="btn btn-secondary">Log In</Link>
            <Link to="/register" className="btn btn-primary">Sign Up</Link>
          </>
        )}
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Navbar />
      <div className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/users/:username" element={<Profile />} />
          <Route path="/games" element={<Games />} />
          <Route path="/games/:id" element={<GameDetail />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/create" element={<CreateGame />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/friends" element={<Friends />} />
        </Routes>
      </div>
      <footer className="footer">Coblox — self-hosted. Not affiliated with Roblox.</footer>
    </AuthProvider>
  );
}
