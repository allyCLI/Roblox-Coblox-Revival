const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const https = require('https');
require('./db');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const gameRoutes = require('./routes/games');
const catalogRoutes = require('./routes/catalog');
const friendsRoutes = require('./routes/friends');
const robloxRoutes = require('./routes/roblox');

const app = express();
const PORT = (process.env.PORT && process.env.PORT !== '0') ? process.env.PORT : 4000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.headers.host, req.url);
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/friends', friendsRoutes);
app.use('/', robloxRoutes);

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) return res.status(404).json({ error: 'not found' });
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => console.log('coblox HTTP server on :' + PORT));
app.listen(80, () => console.log('coblox HTTP server on :80'));

const HTTPS_PORT = process.env.HTTPS_PORT || 443;
const certDir = path.join(__dirname, 'certs');
const selfsignedDir = path.join(__dirname, '..', 'certs_selfsigned');

// Load available certificates. Certificates and keys are never committed.
const sniCerts = {};
function loadCertPair(host, keyPath, certPath) {
  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    sniCerts[host] = {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath),
    };
  }
}
loadCertPair('coblox.com', path.join(certDir, 'coblox.key'), path.join(certDir, 'coblox.crt'));
loadCertPair('roblox.com', path.join(selfsignedDir, 'server.key'), path.join(selfsignedDir, 'server.crt'));

const defaultCert = sniCerts['coblox.com'] || sniCerts['roblox.com'];

function certForHost(hostname) {
  if (!hostname) return null;
  const name = hostname.toLowerCase();
  for (const suffix of ['coblox.com', 'roblox.com']) {
    if (name === suffix || name.endsWith('.' + suffix)) return sniCerts[suffix] || null;
  }
  return null;
}

if (defaultCert) {
  const opts = {
    key: defaultCert.key,
    cert: defaultCert.cert,
    SNICallback: (servername, cb) => {
      const chosen = certForHost(servername) || defaultCert;
      cb(null, chosen ? require('tls').createSecureContext(chosen) : null);
    },
  };
  https.createServer(opts, app).listen(HTTPS_PORT, () => console.log('coblox HTTPS server on :' + HTTPS_PORT + ' (SNI: coblox.com + *.roblox.com)'));
} else {
  console.log('no certs found, HTTPS disabled');
}
