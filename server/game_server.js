const net = require('net');
const PORT = process.env.GAME_PORT || 53640;
const server = net.createServer((socket) => {
  console.log('[game-server] client connected from', socket.remoteAddress, socket.remotePort);
  socket.on('data', (d) => {
    console.log('[game-server] data:', d.toString('hex').slice(0, 200));
  });
  socket.on('close', () => console.log('[game-server] client disconnected'));
  socket.on('error', (e) => console.log('[game-server] socket error:', e.message));
  // Keep connection alive; send a minimal ack
  socket.write(Buffer.from([0x00]));
});
server.listen(PORT, '0.0.0.0', () => console.log('[game-server] listening on :' + PORT));
server.on('error', (e) => console.log('[game-server] listen error:', e.message));
