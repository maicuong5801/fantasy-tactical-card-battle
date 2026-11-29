const path = require('node:path');
const http = require('node:http');
const express = require('express');
const { Server } = require('socket.io');
const { createRoom, joinRoom, setReady, startGame, submitPlan, exchangeEquipment, chooseEquipment, pickOpponentEquipment, arrangeEquipment, nextRound, surrender, replayGame, publicState, privateState, leaveRoom } = require('./src/game');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true } });
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_req, res) => res.json({ ok: true, name: 'Fantasy Tactical Card Battle', version: '0.2.0' }));
const rooms = new Map();
const socketRoom = new Map();

function emitRoom(code) {
  const room = rooms.get(code); if (!room) return;
  for (const p of room.players) {
    const s = io.sockets.sockets.get(p.socketId);
    if (s) s.emit('state', { public: publicState(room), private: privateState(room, p.id) });
  }
}
function reply(socket, event, fn) {
  socket.on(event, (payload = {}, ack = () => {}) => {
    try { const result = fn(payload); ack({ ok: true, ...result }); }
    catch (e) { ack({ ok: false, error: e.message }); }
  });
}
io.on('connection', socket => {
  reply(socket, 'room:create', ({ name, mode, warriorName }) => {
    const room = createRoom(socket.id, name, mode, warriorName);
    rooms.set(room.code, room); socketRoom.set(socket.id, room.code); socket.join(room.code);
    emitRoom(room.code); return { code: room.code, playerId: room.players[0].id };
  });
  reply(socket, 'room:join', ({ code, name, warriorName }) => {
    code = String(code || '').trim().toUpperCase();
    const room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    const player = joinRoom(room, socket.id, name, warriorName); socketRoom.set(socket.id, code); socket.join(code);
    emitRoom(code); return { code, playerId: player.id };
  });
  reply(socket, 'room:ready', ({ ready }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Bạn chưa ở trong phòng.');
    setReady(room, socket.id, !!ready); emitRoom(code); return {};
  });
  reply(socket, 'game:start', () => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    startGame(room, socket.id); emitRoom(code); return {};
  });
  reply(socket, 'game:replay', () => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    replayGame(room, socket.id); emitRoom(code); return {};
  });
  reply(socket, 'game:submit', ({ cards, targets, fallbackTargets, extras }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    submitPlan(room, socket.id, { cards, targets, fallbackTargets, extras }); emitRoom(code); return {};
  });
  reply(socket, 'equipment:exchange', ({ discardIds }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    exchangeEquipment(room, socket.id, discardIds); emitRoom(code); return {};
  });
  reply(socket, 'equipment:choose', ({ cardIds }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    chooseEquipment(room, socket.id, cardIds); emitRoom(code); return {};
  });
  reply(socket, 'equipment:pick', ({ cardId }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    pickOpponentEquipment(room, socket.id, cardId); emitRoom(code); return {};
  });
  reply(socket, 'equipment:arrange', ({ arrangement }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    arrangeEquipment(room, socket.id, arrangement); emitRoom(code); return {};
  });
  reply(socket, 'game:surrender', () => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    surrender(room, socket.id); emitRoom(code); return {};
  });
  reply(socket, 'game:next', () => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    nextRound(room, socket.id); emitRoom(code); return {};
  });
  socket.on('disconnect', () => {
    const code = socketRoom.get(socket.id); if (!code) return;
    const room = rooms.get(code); if (!room) return;
    leaveRoom(room, socket.id); socketRoom.delete(socket.id);
    if (!room.players.length) rooms.delete(code); else emitRoom(code);
  });
});

const port = Number(process.env.PORT || 3000);
server.listen(port, '0.0.0.0', () => console.log(`Fantasy Tactical Card Battle running on ${port}`));
