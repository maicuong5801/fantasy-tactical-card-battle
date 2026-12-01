const crypto = require('node:crypto');
const path = require('node:path');
const http = require('node:http');
const express = require('express');
const { Server } = require('socket.io');
const { createRoom, joinRoom, setReady, startGame, submitPlan, exchangeEquipment, chooseEquipment, pickOpponentEquipment, chooseDisarmWeapon, arrangeEquipment, nextRound, surrender, replayGame, publicState, privateState, leaveRoom, makeCharacter } = require('./src/game');
const PVE = require('./src/pve');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true } });
app.use(express.json({limit:'32kb'}));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api', require('./mail-router'));

// Username changes require the Supabase service-role key on the server (never expose it to the browser).
app.post('/api/account/username', async (req, res) => {
  try {
    const base = process.env.SUPABASE_URL || 'https://lgeqwdiclodtmqjozire.supabase.co';
    const serviceKey = String(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim().replace(/^['\"]|['\"]$/g, '');
    if (!serviceKey) return res.status(503).json({ error: 'Máy chủ chưa cấu hình quyền đổi tên đăng nhập. Hãy bổ sung SUPABASE_SERVICE_ROLE_KEY trong Render.' });
    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ. Hãy đăng nhập lại.' });
    const authHeaders = { apikey: serviceKey, 'Content-Type': 'application/json' };
    const verified = await fetch(base + '/auth/v1/user', { headers: { apikey: serviceKey, Authorization: 'Bearer ' + token } });
    const verifiedBody = await verified.json().catch(() => ({}));
    const user = verifiedBody;
    if (!verified.ok || !user.id) {
      console.error('Supabase token verification failed:', verified.status, verifiedBody);
      const detail = verifiedBody.msg || verifiedBody.message || verifiedBody.error_description || verifiedBody.error || 'Không có thông tin chi tiết từ Supabase.';
      return res.status(401).json({ error: 'Supabase từ chối phiên đăng nhập (HTTP ' + verified.status + '): ' + String(detail).slice(0, 240) });
    }
    const username = String(req.body?.username || '').trim().replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{3,19}$/.test(username)) return res.status(400).json({ error: 'Tên đăng nhập phải có 4–20 ký tự chữ/số hoặc dấu gạch ngang; khoảng trắng sẽ được tự động bỏ.' });
    if (username.toLowerCase() === String(user.email || '').split('@')[0]) return res.json({ ok: true, username });
    const duplicate = await fetch(base + '/rest/v1/game_accounts?select=user_id&username=eq.' + encodeURIComponent(username) + '&limit=1', { headers: authHeaders });
    if (!duplicate.ok) throw new Error('Không kiểm tra được tên đăng nhập: ' + await duplicate.text());
    const found = await duplicate.json();
    if (found.some(row => row.user_id !== user.id)) return res.status(409).json({ error: 'Tên đăng nhập này đã có người sử dụng.' });
    const changed = await fetch(base + '/auth/v1/admin/users/' + encodeURIComponent(user.id), {
      method: 'PUT', headers: authHeaders,
      body: JSON.stringify({ email: username.toLowerCase() + '@example.com', email_confirm: true, user_metadata: { ...(user.user_metadata || {}), username } })
    });
    if (!changed.ok) throw new Error('Không cập nhật được thông tin đăng nhập: ' + await changed.text());
    const saved = await fetch(base + '/rest/v1/game_accounts?user_id=eq.' + encodeURIComponent(user.id), {
      method: 'PATCH', headers: { ...authHeaders, Prefer: 'return=minimal' },
      body: JSON.stringify({ username })
    });
    if (!saved.ok) throw new Error('Tên đăng nhập Auth đã đổi nhưng dữ liệu game chưa đồng bộ: ' + await saved.text());
    res.json({ ok: true, username });
  } catch (error) {
    console.error('Username update failed:', error);
    res.status(500).json({ error: error.message || 'Không thể đổi tên đăng nhập lúc này.' });
  }
});

app.post('/api/account/test-gear', async (req, res) => {
  try {
    const base = process.env.SUPABASE_URL || 'https://lgeqwdiclodtmqjozire.supabase.co';
    const serviceKey = String(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim().replace(/^['"]|['"]$/g, '');
    if (!serviceKey) return res.status(503).json({ error: 'Máy chủ chưa cấu hình quyền cấp trang bị thử nghiệm.' });
    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ.' });
    const verified = await fetch(base + '/auth/v1/user', { headers: { apikey: serviceKey, Authorization: 'Bearer ' + token } });
    const user = await verified.json().catch(() => ({}));
    if (!verified.ok || !user.id) {
      console.error('Supabase test-gear token verification failed:', verified.status, user);
      const detail = user.msg || user.message || user.error_description || user.error || 'Không có thông tin chi tiết từ Supabase.';
      return res.status(401).json({ error: 'Supabase từ chối phiên đăng nhập (HTTP ' + verified.status + '): ' + String(detail).slice(0, 240) });
    }
    const headers = { apikey: serviceKey, 'Content-Type': 'application/json' };
    const query = await fetch(base + '/rest/v1/game_accounts?select=user_id,username,game_state&user_id=eq.' + encodeURIComponent(user.id) + '&limit=1', { headers });
    if (!query.ok) throw new Error('Không đọc được dữ liệu tài khoản: ' + await query.text());
    const rows = await query.json();
    if (!rows.length) return res.status(404).json({ error: 'Không tìm thấy dữ liệu game của tài khoản.' });
    const state = rows[0].game_state || {};

    // One-time repair for the already-issued test helmets: add their missing secondary affixes.
    if (state.testHelmetPackV1 && !state.testHelmetPackV2) {
      const affixes = {
        gray: [
          { kind: 'buff', name: 'đố anh bắt được em', desc: 'SPD +2.', code: 'speed', value: 2 },
          { kind: 'debuff', name: 'vl th què', desc: 'SPD -1.', code: 'limp', value: -1 }
        ],
        blue: [
          { kind: 'buff', name: 'vl ông nhìn máu tôi này', desc: 'HP +5.', code: 'health', value: 5 },
          { kind: 'debuff', name: 'tôi bị ngoo', desc: 'ATK -1.', code: 'confused', value: -1 }
        ],
        gold: [
          { kind: 'buff', name: 'vl ông nhìn máu tôi này', desc: 'HP +5.', code: 'health', value: 5 },
          { kind: 'buff', name: 'đố anh bắt được em', desc: 'SPD +2.', code: 'speed', value: 2 }
        ]
      };
      for (const item of (Array.isArray(state.inventory) ? state.inventory : [])) {
        if (item.testItem && item.type === 'helmet' && affixes[item.tier]) item.lines = affixes[item.tier].map(line => ({ ...line }));
      }
      state.testHelmetPackV2 = true;
      const repaired = await fetch(base + '/rest/v1/game_accounts?user_id=eq.' + encodeURIComponent(user.id), {
        method: 'PATCH', headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({ game_state: state, updated_at: new Date().toISOString() })
      });
      if (!repaired.ok) throw new Error('Không lưu được chỉ số phụ: ' + await repaired.text());
      return res.json({ ok: true, repaired: true, game_state: state });
    }
    if (state.testHelmetPackV2) return res.status(409).json({ error: 'Chỉ số phụ của bộ mũ thử nghiệm đã được cập nhật.' });

    const username = String(user.user_metadata?.username || rows[0].username || user.email || '').split('@')[0].toUpperCase();
    if (username !== 'PLAYER-5UFDHF' || rows[0].username !== 'PLAYER-5UFDHF') return res.status(403).json({ error: 'Gói trang bị này chỉ dành cho tài khoản thử nghiệm ban đầu.' });
    if (state.testHelmetPackV1) return res.status(409).json({ error: 'Tài khoản này đã nhận bộ mũ thử nghiệm.' });
    const now = Date.now();
    const helmets = [
      { id: 'TEST-GRAY-' + now, type: 'helmet', tier: 'gray', tierName: 'Xám', price: 20, mainValue: 2, mainStat: 'HP', lines: [], name: 'Mũ thử nghiệm · Xám', testItem: true },
      { id: 'TEST-BLUE-' + now, type: 'helmet', tier: 'blue', tierName: 'Xanh', price: 50, mainValue: 3, mainStat: 'HP', lines: [], name: 'Mũ thử nghiệm · Xanh', testItem: true },
      { id: 'TEST-GOLD-' + now, type: 'helmet', tier: 'gold', tierName: 'Vàng', price: 80, mainValue: 4, mainStat: 'HP', lines: [], name: 'Mũ thử nghiệm · Vàng', testItem: true }
    ];
    state.inventory = [...(Array.isArray(state.inventory) ? state.inventory : []), ...helmets];
    state.testHelmetPackV1 = true;
    const update = await fetch(base + '/rest/v1/game_accounts?user_id=eq.' + encodeURIComponent(user.id), {
      method: 'PATCH', headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify({ game_state: state, updated_at: new Date().toISOString() })
    });
    if (!update.ok) throw new Error('Không lưu được trang bị: ' + await update.text());
    res.json({ ok: true, items: helmets, game_state: state });
  } catch (error) {
    console.error('Test gear grant failed:', error);
    res.status(500).json({ error: error.message || 'Không thể cấp trang bị thử nghiệm.' });
  }
});

app.get('/health', (_req, res) => res.json({ ok: true, name: 'Fantasy Tactical Card Battle', version: '0.2.0' }));
const rooms = new Map();
const socketRoom = new Map();
const pveRooms = new Map();

function autoPracticeProgress(room) {
  const dummy=room.players.find(p=>p.isDummy);
  if(!dummy||!room.state)return;
  let guard=0;
  while(room.state.phase?.startsWith('equipment-')&&guard++<8){
    const ps=room.state.players[dummy.id];
    if(room.state.phase==='equipment-exchange'&&!ps.equipmentExchangeDone){
      exchangeEquipment(room,dummy.socketId,(ps.equipmentHand||[]).slice(0,2).map(x=>x.id));
    }else if(room.state.phase==='equipment-choose'&&!ps.equipmentChooseDone){
      const hand=[...(ps.equipmentHand||[])].sort(()=>Math.random()-.5);
      chooseEquipment(room,dummy.socketId,hand.slice(0,3).map(x=>x.id));
    }else if(room.state.phase==='equipment-pick'&&!ps.equipmentPickDone){
      const opponent=room.players.find(p=>p.team!==dummy.team);
      const options=room.state.players[opponent.id].equipmentRemaining||[];
      if(!options.length)break;
      pickOpponentEquipment(room,dummy.socketId,options[Math.floor(Math.random()*options.length)].id);
    }else if(room.state.phase==='equipment-arrange'&&!ps.equipmentArrangeDone){
      const items=ps.equipmentToArrange||[];
      const hand=items.find(x=>x.type==='weapon')||items[items.length-1];
      const rest=items.filter(x=>x!==hand);
      const arrangement={head:rest[0]?.id,body:rest[1]?.id,legs:rest[2]?.id,hand:hand?.id};
      arrangeEquipment(room,dummy.socketId,arrangement);
    }else break;
  }
  if(room.state.phase==='planning'){
    const ps=room.state.players[dummy.id];
    if(ps?.alive&&!ps.submitted){
      const cards=(ps.hand||[]).slice(0,3).map(c=>c.id);
      if(cards.length===3)submitPlan(room,dummy.socketId,{cards,targets:{},fallbackTargets:{},extras:[]});
    }
  }
}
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
function emitPveRoom(code){const room=pveRooms.get(code);if(!room)return;for(const p of room.players){const client=io.sockets.sockets.get(p.socketId);if(client)client.emit('pve:state',{code,kind:room.kind,floor:room.floor,battle:room.battle,playerId:p.id,submitted:!!room.pending?.[p.id],hostSocketId:room.hostSocketId,players:room.players.map(x=>({id:x.id,name:x.name}))});}}
function pvePlayer(room,socketId){return room?.players.find(p=>p.socketId===socketId)||null;}
io.on('connection', socket => {
  reply(socket,'pve:create',({kind='dungeon',floor=1,name='Người chơi',warriorName,loadout})=>{
    if(socketRoom.has(socket.id))throw new Error('Hãy rời trận hiện tại trước.');
    if(!['dungeon','boss'].includes(kind))throw new Error('Chế độ PvE không hợp lệ.');
    const id=crypto.randomBytes(3).toString('hex').toUpperCase();
    const player={id:crypto.randomBytes(5).toString('hex'),socketId:socket.id,name:String(name).slice(0,20),warriorName,loadout};
    const room={code:id,kind,floor:Number(floor)||1,hostSocketId:socket.id,players:[player],battle:null};
    const character=makeCharacter({loadout,warriorName});room.battle=PVE.createBattle({kind,floor:room.floor,players:[{id:player.id,name:player.name,character}]});
    pveRooms.set(id,room);socketRoom.set(socket.id,id);socket.join(id);emitPveRoom(id);return {code:id,playerId:player.id};
  });
  reply(socket,'pve:join',({code,name='Người chơi',warriorName,loadout})=>{
    if(socketRoom.has(socket.id))throw new Error('Hãy rời trận hiện tại trước.');
    const room=pveRooms.get(String(code||'').toUpperCase());if(!room)throw new Error('Không tìm thấy phòng PvE.');
    if(room.battle?.round>1||room.battle?.status!=='active')throw new Error('Trận đã bắt đầu, không thể tham gia.');
    if(room.players.length>=3)throw new Error('Đội PvE tối đa 3 người.');
    const player={id:crypto.randomBytes(5).toString('hex'),socketId:socket.id,name:String(name).slice(0,20),warriorName,loadout};
    room.players.push(player);room.battle.members.push(PVE.createPveMember({id:player.id,name:player.name,character:makeCharacter({loadout,warriorName})}));
    socketRoom.set(socket.id,room.code);socket.join(room.code);emitPveRoom(room.code);return {code:room.code,playerId:player.id};
  });
  reply(socket,'pve:act',({actions})=>{
    const code=socketRoom.get(socket.id),room=pveRooms.get(code),player=pvePlayer(room,socket.id);if(!player)throw new Error('Bạn chưa ở trong phòng PvE.');
    if(room.battle.status!=='active')throw new Error('Trận đấu đã kết thúc.');
    room.pending=room.pending||{};if(room.pending[player.id])throw new Error('Bạn đã xác nhận lượt này.');
    if(!Array.isArray(actions)||actions.length!==3||new Set(actions.map(a=>a?.type)).size!==3||actions.some(a=>!['ATK','DEF','SKILL','LOCK'].includes(a?.type)))throw new Error('Chọn đúng 3 lá khác nhau trong 4 lá.');
    room.pending[player.id]={playerId:player.id,actions};const living=room.players.filter(p=>room.battle.members.find(m=>m.id===p.id)?.alive);
    if(living.every(p=>room.pending[p.id])){
      const plans=room.players.map(p=>room.pending[p.id]||{playerId:p.id,actions:[{type:'ATK'},{type:'ATK'},{type:'ATK'}]});
      PVE.resolveTurn(room.battle,plans);room.pending={};
    }
    emitPveRoom(code);return {};
  });
  reply(socket,'pve:claim',({})=>{
    const code=socketRoom.get(socket.id),room=pveRooms.get(code),player=pvePlayer(room,socket.id);if(!player)throw new Error('Bạn chưa ở trong phòng PvE.');
    const reward=room.kind==='boss'?PVE.claimBossReward(room.battle,player.id):PVE.claimDungeonReward(room.battle,player.id);
    emitPveRoom(code);return {reward};
  });
  reply(socket,'pve:next-floor',()=>{
    const code=socketRoom.get(socket.id),room=pveRooms.get(code),player=pvePlayer(room,socket.id);if(!player||player.socketId!==room.hostSocketId)throw new Error('Chỉ chủ phòng có thể chuyển tầng.');
    if(room.kind!=='dungeon'||room.floor>=5||room.battle.status!=='finished'||room.battle.enemies.some(e=>e.alive)||!room.players.every(p=>room.battle.reward?.claimed?.some(x=>x.playerId===p.id)))throw new Error('Chưa thể sang tầng tiếp theo: cần hoàn thành và nhận thưởng của cả đội.');
    room.floor++;const members=room.battle.members.map(m=>({id:m.id,name:m.name,character:m.character}));
    room.battle=PVE.createBattle({kind:'dungeon',floor:room.floor,players:members});room.pending={};emitPveRoom(code);return {};
  });

  reply(socket, 'practice:start', ({ name, warriorName, loadout }) => {
    const activeCode=socketRoom.get(socket.id);
    if(activeCode){
      const activeRoom=rooms.get(activeCode);
      if(activeRoom?.practice&&activeRoom.status==='playing'){
        const activePlayer=activeRoom.players.find(p=>p.socketId===socket.id);
        if(activePlayer){socket.join(activeCode);emitRoom(activeCode);return {code:activeCode,playerId:activePlayer.id,public:publicState(activeRoom),private:privateState(activeRoom,activePlayer.id)};}
      }
      if(activeRoom&&!activeRoom.practice)throw new Error('Bạn đang ở trong một phòng khác.');
      if(activeRoom?.practice)rooms.delete(activeCode);
      socketRoom.delete(socket.id);
    }
    const room=createRoom(socket.id,name,'1v1',warriorName,loadout);
    const dummySocketId='practice-dummy-'+room.code;
    const dummy=joinRoom(room,dummySocketId,'Bù nhìn','Bù nhìn');
    dummy.isDummy=true;
    room.practice=true;
    setReady(room,socket.id,true);
    setReady(room,dummySocketId,true);
    startGame(room,socket.id);
    rooms.set(room.code,room);
    socketRoom.set(socket.id,room.code);
    socket.join(room.code);
    try{autoPracticeProgress(room);}catch(error){console.error('[Practice] Dummy auto-play failed:',error);}
    emitRoom(room.code);
    return {code:room.code,playerId:room.players[0].id,public:publicState(room),private:privateState(room,room.players[0].id)};
  });
  reply(socket, 'room:create', ({ name, mode, warriorName, loadout }) => {
    const room = createRoom(socket.id, name, mode, warriorName, loadout);
    rooms.set(room.code, room); socketRoom.set(socket.id, room.code); socket.join(room.code);
    emitRoom(room.code); return { code: room.code, playerId: room.players[0].id };
  });
  reply(socket, 'room:join', ({ code, name, warriorName, loadout }) => {
    code = String(code || '').trim().toUpperCase();
    const room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    const player = joinRoom(room, socket.id, name, warriorName, loadout); socketRoom.set(socket.id, code); socket.join(code);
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
  reply(socket, 'game:submit', ({ cards, targets, fallbackTargets, extras, heals }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    submitPlan(room, socket.id, { cards, targets, fallbackTargets, extras, heals }); autoPracticeProgress(room); emitRoom(code); return {};
  });
  reply(socket, 'equipment:exchange', ({ discardIds }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    exchangeEquipment(room, socket.id, discardIds); autoPracticeProgress(room); emitRoom(code); return {};
  });
  reply(socket, 'equipment:choose', ({ cardIds }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    chooseEquipment(room, socket.id, cardIds); autoPracticeProgress(room); emitRoom(code); return {};
  });
  reply(socket, 'equipment:pick', ({ cardId }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    pickOpponentEquipment(room, socket.id, cardId); autoPracticeProgress(room); emitRoom(code); return {};
  });
  reply(socket, 'equipment:disarm', ({ slot }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    chooseDisarmWeapon(room, socket.id, slot); emitRoom(code); return {};
  });
  reply(socket, 'equipment:arrange', ({ arrangement }) => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    arrangeEquipment(room, socket.id, arrangement); autoPracticeProgress(room); emitRoom(code); return {};
  });
  reply(socket, 'game:surrender', () => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    surrender(room, socket.id); emitRoom(code); return {};
  });
  reply(socket, 'game:next', () => {
    const code = socketRoom.get(socket.id), room = rooms.get(code); if (!room) throw new Error('Không tìm thấy phòng.');
    nextRound(room, socket.id); autoPracticeProgress(room); emitRoom(code); return {};
  });
  socket.on('disconnect', () => {
    const code = socketRoom.get(socket.id);
    if (!code) return;
    socketRoom.delete(socket.id);
    const pveRoom=pveRooms.get(code);
    if(pveRoom){pveRoom.players=pveRoom.players.filter(p=>p.socketId!==socket.id);if(pveRoom.battle)pveRoom.battle.members=pveRoom.battle.members.filter(m=>pveRoom.players.some(p=>p.id===m.id));if(!pveRoom.players.length)pveRooms.delete(code);else{if(pveRoom.hostSocketId===socket.id)pveRoom.hostSocketId=pveRoom.players[0].socketId;emitPveRoom(code);}return;}
    const room = rooms.get(code);
    if (!room) return;
    if(room.practice){rooms.delete(code);return;}
    leaveRoom(room, socket.id);
    if (!room.players.length) rooms.delete(code); else emitRoom(code);
  });
});

const port = Number(process.env.PORT || 3000);
server.listen(port, '0.0.0.0', () => console.log(`Fantasy Tactical Card Battle running on ${port}`));
