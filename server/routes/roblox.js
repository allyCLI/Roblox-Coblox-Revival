const express = require('express');
const router = express.Router();

// Client version check
router.get('/v2/client-version/WindowsPlayer', (req, res) => {
  res.json({ version: '0.690.0.0', clientVersionUpload: 'version-c1f9d027352b4852', bootstrapperVersion: '2,690,0,0' });
});
router.get('/v2/client-version/*', (req, res) => {
  res.json({ version: '0.690.0.0', clientVersionUpload: 'version-c1f9d027352b4852' });
});

// Player bootstrap channel query. Keep this JSON endpoint ahead of the site's
// catch-all so the native client never receives index.html for an API request.
router.get('/v2/user-channel', (req, res) => {
  res.json({
    channelName: 'production',
    clientVersion: '0.751.0.7511602',
    clientVersionUpload: 'version-c1f9d027352b4852',
  });
});

// Application settings
router.get('/v2/settings/application', (req, res) => {
  res.json({
    applicationSettings: {
      'FFlagHandleAltEnterFullscreenManually': 'False',
      'DFFlagHttpUseEmbeddedCaCerts': 'False',
    },
  });
});

// Compressed settings (dcz) - client fetches this at startup; return empty JSON
// to avoid crash on HTML response
router.get('/v2/settings-compressed/*', (req, res) => {
  res.json({ applicationSettings: {
    'FFlagHandleAltEnterFullscreenManually': 'False',
    'DFFlagHttpUseEmbeddedCaCerts': 'False',
  } });
});
router.all('/v2/settings-compressed/*', (req, res) => {
  res.json({ applicationSettings: {
    'FFlagHandleAltEnterFullscreenManually': 'False',
    'DFFlagHttpUseEmbeddedCaCerts': 'False',
  } });
});

// Place details
router.get('/v1/games/multiget-place-details', (req, res) => {
  res.json([{ placeId: req.query.placeIds, name: 'Coblox Place', description: '', url: '', builder: 'Coblox', builderId: 1, isPlayable: true, reasonProhibited: 'None', universeId: 1, universeRootPlaceId: req.query.placeIds }]);
});

// Game join (teleport) - return a fake game server
router.post('/v1/games/get-server', (req, res) => {
  res.json({ jobId: 'coblox-job-1', status: 2, joinScriptUrl: 'http://localhost:4000/join-script', authenticationUrl: 'http://localhost:4000', authenticationTicket: 'coblox-ticket' });
});
router.get('/game/join', (req, res) => {
  res.json({ jobId: 'coblox-job-1', status: 2 });
});

// User info
router.get('/mobileapi/userinfo', (req, res) => {
  res.json({ UserID: 1, UserName: 'roblox', RobuxBalance: 1000, TicketsBalance: 0, ThumbnailUrl: '', Premium: true });
});

// Asset delivery - redirect to local
router.get('/v1/assets/*', (req, res) => {
  res.status(204).end();
});

// Asset prewarm/batch are intentionally empty in the local revival stack.
// Return valid JSON rather than the web site's HTML fallback.
router.all('/v3/assets/prewarm', (req, res) => {
  res.status(200).json([]);
});
router.all('/v3/assets/batch', (req, res) => {
  res.status(200).json([]);
});


// Classic revival join flow (used by --play -a -t -j args)
router.all('/Login/Negotiate.ashx', (req, res) => {
  res.type('text/plain').send('CobloxAuthTicket-' + Date.now());
});

router.all('/game/PlaceLauncher.ashx', (req, res) => {
  const placeId = req.query.placeId || req.query.placeid || 1;
  const script = `<?xml version="1.0" encoding="utf-8"?>
<GameJoin>
  <JobId>coblox-job-1</JobId>
  <Status>2</Status>
  <JoinScriptUrl>http://localhost/game/join.ashx?placeId=${placeId}</JoinScriptUrl>
  <AuthenticationUrl>http://localhost/Login/Negotiate.ashx</AuthenticationUrl>
  <AuthenticationTicket>CobloxAuthTicket</AuthenticationTicket>
  <MachineAddress>127.0.0.1</MachineAddress>
  <ServerPort>53640</ServerPort>
</GameJoin>`;
  res.type('application/xml').send(script);
});

router.all('/game/join.ashx', (req, res) => {
  res.type('text/plain').send('ok');
});


// Auth endpoints for client login flow
router.post('/v1/login', (req, res) => {
  res.json({ user: { id: 1, name: 'roblox', displayName: 'roblox' } });
});
router.all('/v1/users/authenticated', (req, res) => {
  const cookie = req.headers.cookie || '';
  if (!cookie.includes('.ROBLOSECURITY')) {
    return res.status(401).json({ errors: [{ code: 0, message: 'Authentication cookie is empty' }] });
  }
  res.json({ id: 1, name: 'roblox', displayName: 'roblox' });
});
router.all('/v1/users/authenticated/app-launch-info', (req, res) => {
  res.json({ launchMode: 'Native', isPlayTogetherGame: false });
});
router.all('/v2/auth/metadata', (req, res) => {
  res.json({ isUpdateUsernameEnabled: false, isTwoStepVerificationEnabled: false, usePreferredAuthenticator: false });
});
router.all('/v1/account/pin/status', (req, res) => {
  res.json({ isEnabled: false });
});
router.all('/v1/users/authenticated/app-launch-info', (req, res) => {
  res.json({ launchMode: 'Native', isPlayTogetherGame: false });
});
router.all('/attribution/v1/events/post-authentication', (req, res) => {
  res.status(200).json({});
});
router.all('/v1/account/pin', (req, res) => {
  res.status(200).json({ isEnabled: false });
});


// Additional auth endpoints
router.all('/v1/account/authenticated', (req, res) => {
  res.json({ id: 1, name: 'roblox', displayName: 'roblox' });
});

router.all('/v1/signup', (req, res) => {
  res.json({ user: { id: 1, name: 'roblox', displayName: 'roblox' } });
});
router.all('/login', (req, res) => {
  res.json({ user: { id: 1, name: 'roblox', displayName: 'roblox' } });
});
router.all('/mobileapi/userinfo', (req, res) => {
  res.json({ UserID: 1, UserName: 'roblox', RobuxBalance: 1000, TicketsBalance: 0, ThumbnailUrl: '', Premium: true });
});


// Catch-all: return 200 for any unmatched route so the client doesn't hang
router.all('*', (req, res) => {
  console.log('[catch-all]', req.method, req.headers.host, req.path);
  res.status(200).json({});
});


// Login endpoint - validates against local DB
router.post('/v2/login', (req, res) => {
  const { ctype, cvalue, password } = req.body || {};
  const username = cvalue || req.body?.username;
  const db = require('../db');
  const bcrypt = require('bcryptjs');
  const user = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(username, username);
  if (!user || !bcrypt.compareSync(password || '', user.password_hash)) {
    return res.status(400).json({ errors: [{ code: 3, message: 'Invalid credentials' }] });
  }
  const safe = { id: user.id, name: user.username, displayName: user.display_name || user.username };
  res.cookie('.ROBLOSECURITY', 'coblox-token-' + user.id, { path: '/', httpOnly: true });
  res.json({
    user: safe,
    twoStepVerificationData: null,
    identityVerificationLoginTicket: null,
    isBanned: false,
    accountBlob: null,
    shouldUpdateEmail: false,
    recoveryEmail: null,
    passkeyRegistrationSucceeded: false,
    shouldAutoLoginFromRecovery: false,
    shouldPrompt2svRemoval: false,
    shouldPromptPasskeyAddition: false,
    shouldPromptCredentialInvalidation: false
  });
});
router.all('/v2/login', (req, res) => {
  if (req.method === 'POST') return res.status(405).end();
  res.json({ user: { id: 1, name: 'roblox', displayName: 'roblox' } });
});


// User roles endpoint
router.all('/v1/users/authenticated/roles', (req, res) => {
  res.json([]);
});
// User settings
router.all('/v1/user/get-user-settings', (req, res) => {
  res.json({ theme: 'Light' });
});
// Account info
router.all('/v1/account/info', (req, res) => {
  res.json({ name: 'roblox', displayName: 'roblox' });
});
// Age bracket
router.all('/v1/user/get-age-bracket', (req, res) => {
  res.json({ ageBracket: 0 });
});

module.exports = router;
