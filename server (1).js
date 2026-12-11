const path = require('path');
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');

const app = express();
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.get('/health', (req, res) => res.send('ok'));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

const clean = (v, n) => String(v ?? '').slice(0, n);

wss.on('connection', ws => {
  ws.room = 'lobby';
  ws.name = 'Pemain';
  ws.on('message', raw => {
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.type === 'join') {
      ws.name = clean(m.name, 20) || 'Pemain';
      ws.room = clean(m.room, 30) || 'lobby';
      return;
    }
    if (m.type === 'chat' || m.type === 'room') {
      const out = JSON.stringify({
        type: m.type,
        name: ws.name,
        text: m.type === 'chat' ? clean(m.text, 300) : undefined,
        data: m.type === 'room' ? m.data : undefined
      });
      wss.clients.forEach(c => {
        if (c.readyState === 1 && c.room === ws.room && (m.type === 'chat' || c !== ws)) c.send(out);
      });
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Kreaverse jalan di port ' + PORT));
