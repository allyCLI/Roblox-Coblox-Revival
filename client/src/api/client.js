const BASE = '/api';

function token() { return localStorage.getItem('coblox_token'); }
function setToken(t) { if (t) localStorage.setItem('coblox_token', t); else localStorage.removeItem('coblox_token'); }

async function req(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  const t = token();
  if (t) headers.Authorization = 'Bearer ' + t;
  const r = await fetch(BASE + path, { ...opts, headers });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || ('HTTP ' + r.status));
  return data;
}

export const api = {
  token, setToken,
  register: (b) => req('/auth/register', { method: 'POST', body: JSON.stringify(b) }),
  login: (b) => req('/auth/login', { method: 'POST', body: JSON.stringify(b) }),
  me: () => req('/users/me'),
  updateMe: (b) => req('/users/me', { method: 'PATCH', body: JSON.stringify(b) }),
  user: (u) => req('/users/' + encodeURIComponent(u)),
  games: (q = {}) => req('/games?' + new URLSearchParams(q).toString()),
  game: (id) => req('/games/' + id),
  createGame: (b) => req('/games', { method: 'POST', body: JSON.stringify(b) }),
  updateGame: (id, b) => req('/games/' + id, { method: 'PATCH', body: JSON.stringify(b) }),
  likeGame: (id) => req('/games/' + id + '/like', { method: 'POST' }),
  catalog: (q = {}) => req('/catalog?' + new URLSearchParams(q).toString()),
  buyItem: (id) => req('/catalog/' + id + '/buy', { method: 'POST' }),
  inventory: () => req('/catalog/inventory/me'),
  equipItem: (id) => req('/catalog/inventory/' + id + '/equip', { method: 'POST' }),
  friends: () => req('/friends'),
  pendingFriends: () => req('/friends/pending'),
  addFriend: (u) => req('/friends/' + encodeURIComponent(u), { method: 'POST' }),
  acceptFriend: (id) => req('/friends/' + id + '/accept', { method: 'POST' }),
};
export default api;
