const test = require('node:test');
const assert = require('node:assert/strict');
const { createRoom, joinRoom, setReady, startGame, submitPlan, exchangeEquipment, chooseEquipment, pickOpponentEquipment, chooseDisarmWeapon, arrangeEquipment, publicState, privateState, createDeck, replayGame } = require('../src/game');


function finishEquipmentDraft(room) {
  const players=room.players;
  if(room.state.phase==='equipment-exchange'){
    for(const p of players){const ps=room.state.players[p.id];if(!ps.equipmentExchangeDone)exchangeEquipment(room,p.socketId,ps.equipmentHand.slice(0,2).map(x=>x.id));}
  }
  if(room.state.phase==='equipment-choose'){
    for(const p of players){const ps=room.state.players[p.id];chooseEquipment(room,p.socketId,ps.equipmentHand.slice(0,3).map(x=>x.id));}
  }
  if(room.state.phase==='equipment-pick'){
    for(const p of players){
      const own=players.filter(x=>x.team===p.team),enemy=players.filter(x=>x.team!==p.team);
      const target=enemy[own.findIndex(x=>x.id===p.id)];
      pickOpponentEquipment(room,p.socketId,room.state.players[target.id].equipmentRemaining[0].id);
    }
  }
  if(room.state.phase==='equipment-arrange'){
    for(const p of players){
      const ps=room.state.players[p.id],items=ps.equipmentToArrange,weapon=items.find(x=>x.type==='weapon');
      const slots=weapon?['head','body','legs']:['head','body','legs','hand'],arrangement={};
      items.filter(x=>x.id!==weapon?.id).forEach((item,i)=>arrangement[slots[i]]=item.id);
      if(weapon)arrangement.hand=weapon.id;
      arrangeEquipment(room,p.socketId,arrangement);
    }
  }
}

test('deck follows the provisional 5:3:2:2 ratio', () => {
  const deck = createDeck(1);
  const counts = deck.reduce((a,c)=>(a[c.type]=(a[c.type]||0)+1,a),{});
  assert.deepEqual(counts,{ATK:5,DEF:3,SKILL:2,LOCK:2});
});

test('a full 1v1 lobby starts and advances to round-end after both plans', () => {
  const room = createRoom('s1','Alpha','1v1');
  const a = room.players[0];
  const b = joinRoom(room,'s2','Beta');
  setReady(room,'s1',true); setReady(room,'s2',true);
  startGame(room,'s1');finishEquipmentDraft(room);
  assert.equal(room.status,'playing');
  const pa=room.state.players[a.id], pb=room.state.players[b.id];
  assert.equal(pa.hand.length,6); assert.equal(pb.hand.length,6);
  const makePlan=(ps,target)=>({cards:ps.hand.slice(0,3).map(c=>c.id),targets:{0:target,1:target,2:target},extras:[]});
  submitPlan(room,'s1',makePlan(pa,b.id));
  submitPlan(room,'s2',makePlan(pb,a.id));
  assert.ok(['round-end','finished'].includes(room.state.phase));
  assert.equal(publicState(room).players.length,2);
});

test('room refuses to start until all players are ready', () => {
  const room = createRoom('s1','Alpha','1v1');
  joinRoom(room,'s2','Beta');
  setReady(room,'s1',true);
  assert.throws(()=>startGame(room,'s1'),/tất cả/i);
});

test('in 1v1 a slower ATK loses to a faster ATK at the same position', () => {
  const room=createRoom('a','Alpha','1v1');const a=room.players[0],b=joinRoom(room,'b','Beta');
  setReady(room,'a',true);setReady(room,'b',true);startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id],B=room.state.players[b.id];
  A.character.spd=4;B.character.spd=3;A.character.atk=3;B.character.atk=3;A.character.hp=20;B.character.hp=20;A.character.maxHp=20;B.character.maxHp=20;
  A.hand=[{id:'a1',type:'ATK'},{id:'a2',type:'DEF'},{id:'a3',type:'DEF'},{id:'a4',type:'DEF'},{id:'a5',type:'DEF'},{id:'a6',type:'DEF'}];
  B.hand=[{id:'b1',type:'ATK'},{id:'b2',type:'DEF'},{id:'b3',type:'DEF'},{id:'b4',type:'DEF'},{id:'b5',type:'DEF'},{id:'b6',type:'DEF'}];
  submitPlan(room,'a',{cards:['a1','a2','a3'],targets:{0:b.id}});
  submitPlan(room,'b',{cards:['b1','b2','b3'],targets:{0:a.id}});
  assert.equal(A.character.hp,20);assert.equal(B.character.hp,17);
});

test('a player can lock only one opponent per round', () => {
  const room=createRoom('a','Alpha','2v2');const a=room.players[0],b=joinRoom(room,'b','Bravo'),c=joinRoom(room,'c','Charlie'),d=joinRoom(room,'d','Delta');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id],B=room.state.players[b.id],C=room.state.players[c.id],D=room.state.players[d.id];
  A.hand=[{id:'l1',type:'LOCK'},{id:'l2',type:'LOCK'},{id:'d1',type:'DEF'},{id:'d2',type:'DEF'},{id:'d3',type:'DEF'},{id:'d4',type:'DEF'}];
  for(const [ps,prefix] of [[B,'b'],[C,'c'],[D,'d']])ps.hand=Array.from({length:6},(_,i)=>({id:prefix+i,type:'DEF'}));
  submitPlan(room,'a',{cards:['l1','l2','d1'],targets:{0:b.id,1:d.id}});
  submitPlan(room,'b',{cards:['b0','b1','b2']});
  submitPlan(room,'c',{cards:['c0','c1','c2']});
  submitPlan(room,'d',{cards:['d0','d1','d2']});
  assert.equal(B.lockedUntil,1);assert.equal(D.lockedUntil,undefined);
});

test('a solo player can surrender and lose the match', () => {
  const { surrender } = require('../src/game');
  const room=createRoom('a','Alpha','1v1');joinRoom(room,'b','Beta');
  setReady(room,'a',true);setReady(room,'b',true);startGame(room,'a');finishEquipmentDraft(room);
  surrender(room,'a');
  assert.equal(room.status,'finished');assert.equal(room.state.winner,1);
});

test('a teammate support card resolves simultaneously with the recipient action', () => {
  const room=createRoom('a','Alpha','2v2');
  const a=room.players[0],b=joinRoom(room,'b','Bravo'),c=joinRoom(room,'c','Charlie'),d=joinRoom(room,'d','Delta');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id],B=room.state.players[b.id],C=room.state.players[c.id],D=room.state.players[d.id];
  A.character.spd=2;C.character.spd=4;B.character.spd=3;D.character.spd=1;
  C.character.race='elf';B.character.race='orc';
  A.hand=[{id:'ad1',type:'DEF'},{id:'ad2',type:'DEF'},{id:'ad3',type:'DEF'},{id:'lock-support',type:'LOCK'},{id:'ad5',type:'ATK'},{id:'ad6',type:'ATK'}];
  C.hand=[{id:'cskill',type:'SKILL'},{id:'cd2',type:'DEF'},{id:'cd3',type:'DEF'},{id:'cd4',type:'ATK'},{id:'cd5',type:'ATK'},{id:'cd6',type:'ATK'}];
  B.hand=[{id:'bskill',type:'SKILL'},{id:'bd2',type:'DEF'},{id:'bd3',type:'DEF'},{id:'bd4',type:'ATK'},{id:'bd5',type:'ATK'},{id:'bd6',type:'ATK'}];
  D.hand=Array.from({length:6},(_,i)=>({id:'d'+i,type:'DEF'}));
  submitPlan(room,'a',{cards:['ad1','ad2','ad3'],extras:[{from:a.id,to:c.id,cardId:'lock-support',position:0,target:b.id}]});
  submitPlan(room,'c',{cards:['cskill','cd2','cd3']});
  submitPlan(room,'b',{cards:['bskill','bd2','bd3']});
  submitPlan(room,'d',{cards:['d0','d1','d2']});
  assert.equal(C.character.usedSkill,true);
  assert.equal(B.character.usedSkill,false);
  assert.equal(B.lockedUntil,1);
});

test('equal-SPD ATKs in 1v1 deal damage simultaneously', () => {
  const room=createRoom('a','Alpha','1v1');const a=room.players[0],b=joinRoom(room,'b','Beta');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id],B=room.state.players[b.id];
  A.character.spd=B.character.spd=3;A.character.atk=B.character.atk=3;A.character.hp=B.character.hp=20;A.character.maxHp=B.character.maxHp=20;
  A.hand=[{id:'aa',type:'ATK'},{id:'ab',type:'DEF'},{id:'ac',type:'DEF'},{id:'ad',type:'DEF'},{id:'ae',type:'DEF'},{id:'af',type:'DEF'}];
  B.hand=[{id:'ba',type:'ATK'},{id:'bb',type:'DEF'},{id:'bc',type:'DEF'},{id:'bd',type:'DEF'},{id:'be',type:'DEF'},{id:'bf',type:'DEF'}];
  submitPlan(room,'a',{cards:['aa','ab','ac'],targets:{0:b.id}});submitPlan(room,'b',{cards:['ba','bb','bc'],targets:{0:a.id}});
  assert.equal(A.character.hp,17);assert.equal(B.character.hp,17);
});

test('ATK uses the selected backup target if the primary target falls first', () => {
  const room=createRoom('a','Alpha','2v2');const a=room.players[0],b=joinRoom(room,'b','Bravo'),c=joinRoom(room,'c','Charlie'),d=joinRoom(room,'d','Delta');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id],B=room.state.players[b.id],C=room.state.players[c.id],D=room.state.players[d.id];
  A.character.spd=2;C.character.spd=4;B.character.spd=1;D.character.spd=1;
  A.character.atk=2;C.character.atk=2;B.character.hp=1;B.character.maxHp=20;D.character.hp=20;D.character.maxHp=20;
  A.hand=[{id:'a-atk',type:'ATK'},{id:'a-d1',type:'DEF'},{id:'a-d2',type:'DEF'},{id:'a-d3',type:'DEF'},{id:'a-d4',type:'DEF'},{id:'a-d5',type:'DEF'}];
  C.hand=[{id:'c-atk',type:'ATK'},{id:'c-d1',type:'DEF'},{id:'c-d2',type:'DEF'},{id:'c-d3',type:'DEF'},{id:'c-d4',type:'DEF'},{id:'c-d5',type:'DEF'}];
  B.hand=Array.from({length:6},(_,i)=>({id:'b'+i,type:'DEF'}));D.hand=Array.from({length:6},(_,i)=>({id:'d'+i,type:'DEF'}));
  submitPlan(room,'a',{cards:['a-atk','a-d1','a-d2'],targets:{0:b.id},fallbackTargets:{0:d.id}});
  submitPlan(room,'c',{cards:['c-atk','c-d1','c-d2'],targets:{0:b.id}});
  submitPlan(room,'b',{cards:['b0','b1','b2']});submitPlan(room,'d',{cards:['d0','d1','d2']});
  assert.equal(B.alive,false);assert.equal(D.character.hp,19);
});


test('1v1 automatically targets the only opponent without target selections', () => {
  const room=createRoom('a','Alpha','1v1');const a=room.players[0],b=joinRoom(room,'b','Beta');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id],B=room.state.players[b.id];
  A.hand=[{id:'auto-atk',type:'ATK'},{id:'a2',type:'DEF'},{id:'a3',type:'DEF'},{id:'a4',type:'DEF'},{id:'a5',type:'DEF'},{id:'a6',type:'DEF'}];
  B.hand=[{id:'b1',type:'DEF'},{id:'b2',type:'DEF'},{id:'b3',type:'DEF'},{id:'b4',type:'DEF'},{id:'b5',type:'DEF'},{id:'b6',type:'DEF'}];
  submitPlan(room,'a',{cards:['auto-atk','a2','a3']});
  submitPlan(room,'b',{cards:['b1','b2','b3']});
  assert.equal(B.character.hp,B.character.maxHp-Math.floor(A.character.atk/2));
});

test('3v3 allows two different teammates to contribute one support card each', () => {
  const room=createRoom('a','Alpha','3v3');
  const a=room.players[0],b=joinRoom(room,'b','Bravo'),c=joinRoom(room,'c','Charlie'),d=joinRoom(room,'d','Delta'),e=joinRoom(room,'e','Echo'),f=joinRoom(room,'f','Foxtrot');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  const states=Object.fromEntries(room.players.map(p=>[p.id,room.state.players[p.id]]));
  for(const [i,p] of room.players.entries())states[p.id].hand=Array.from({length:6},(_,j)=>({id:p.name+'-'+j,type:'DEF'}));
  states[a.id].hand[3]={id:'support-a',type:'DEF'};
  states[c.id].hand[3]={id:'support-c',type:'DEF'};
  submitPlan(room,'a',{cards:['Alpha-0','Alpha-1','Alpha-2'],extras:[{from:a.id,to:e.id,cardId:'support-a',position:1}]});
  submitPlan(room,'c',{cards:['Charlie-0','Charlie-1','Charlie-2'],extras:[{from:c.id,to:a.id,cardId:'support-c',position:2}]});
  submitPlan(room,'b',{cards:['Bravo-0','Bravo-1','Bravo-2']});
  submitPlan(room,'d',{cards:['Delta-0','Delta-1','Delta-2']});
  submitPlan(room,'e',{cards:['Echo-0','Echo-1','Echo-2']});
  submitPlan(room,'f',{cards:['Foxtrot-0','Foxtrot-1','Foxtrot-2']});
  assert.equal(states[e.id].plan.cards[1].support.length,1);
  assert.equal(states[a.id].plan.cards[2].support.length,1);
  assert.equal(publicState(room).teamSupportUsed[0],2);
});


test('equipment exchange is mandatory when the initial six contain no weapon and leaves five cards', () => {
  const room=createRoom('a','Alpha','1v1'),a=room.players[0],b=joinRoom(room,'b','Beta');
  setReady(room,'a',true);setReady(room,'b',true);startGame(room,'a');
  const A=room.state.players[a.id],B=room.state.players[b.id];
  A.equipmentHand=Array.from({length:6},(_,i)=>({id:'a-e'+i,type:['helmet','armor','boots'][i%3],race:'human',tier:1}));
  B.equipmentHand=[{id:'b-w',type:'weapon',race:'elf',tier:2},...Array.from({length:5},(_,i)=>({id:'b-e'+i,type:'armor',race:'dwarf',tier:1}))];
  A.equipmentExchangeDone=false;B.equipmentExchangeDone=true;room.state.phase='equipment-exchange';
  exchangeEquipment(room,'a',['a-e0','a-e1']);
  assert.equal(A.equipmentHand.length,5);
  assert.ok(A.equipmentHand.some(x=>x.type==='weapon'));
  assert.equal(room.state.phase,'equipment-choose');
});

test('opponent-selected weapon replaces the player-selected weapon', () => {
  const room=createRoom('a','Alpha','1v1'),a=room.players[0],b=joinRoom(room,'b','Beta');
  setReady(room,'a',true);setReady(room,'b',true);startGame(room,'a');
  const A=room.state.players[a.id],B=room.state.players[b.id];
  const ownWeapon={id:'own-sword',type:'weapon',race:'human',tier:2};
  const rivalWeapon={id:'rival-bow',type:'weapon',race:'elf',tier:3};
  A.equipmentSelected=[ownWeapon,{id:'a-armor',type:'armor',race:'human',tier:1},{id:'a-boots',type:'boots',race:'dwarf',tier:2}];
  A.equipmentRemaining=[rivalWeapon,{id:'a-left-1',type:'helmet',race:'elf',tier:1}];
  B.equipmentSelected=[{id:'b-helmet',type:'helmet',race:'orc',tier:1},{id:'b-armor',type:'armor',race:'orc',tier:2},{id:'b-boots',type:'boots',race:'human',tier:1}];
  B.equipmentRemaining=[{id:'b-left',type:'armor',race:'dwarf',tier:1}];
  room.state.phase='equipment-pick';
  pickOpponentEquipment(room,'b',rivalWeapon.id);
  pickOpponentEquipment(room,'a','b-left');
  assert.equal(room.state.phase,'equipment-arrange');
  assert.equal(A.equipmentToArrange.length,3);
  assert.ok(A.equipmentToArrange.some(x=>x.id===rivalWeapon.id));
  assert.ok(!A.equipmentToArrange.some(x=>x.id===ownWeapon.id));
  assert.equal(A.equipmentToArrange.filter(x=>x.type==='weapon').length,1);
});


test('equipment can occupy any body slot, but a weapon must occupy the hand slot', () => {
  const room=createRoom('a','Alpha','1v1'),a=room.players[0],b=joinRoom(room,'b','Beta');
  setReady(room,'a',true);setReady(room,'b',true);startGame(room,'a');
  const A=room.state.players[a.id];
  const weapon={id:'equip-weapon',type:'weapon',race:'human',tier:2};
  const boots={id:'equip-boots',type:'boots',race:'elf',tier:1};
  const armor={id:'equip-armor',type:'armor',race:'dwarf',tier:2};
  const helmet={id:'equip-helmet',type:'helmet',race:'human',tier:1};
  A.equipmentToArrange=[weapon,boots,armor,helmet];room.state.phase='equipment-arrange';
  assert.throws(()=>arrangeEquipment(room,'a',{head:weapon.id,body:boots.id,legs:armor.id,hand:helmet.id}),/ô tay/i);
  arrangeEquipment(room,'a',{head:boots.id,body:helmet.id,legs:armor.id,hand:weapon.id});
  assert.equal(A.character.gear.head.type,'boots');
  assert.equal(A.character.gear.body.type,'helmet');
  assert.equal(A.character.gear.legs.type,'armor');
  assert.equal(A.character.gear.hand.type,'weapon');
  assert.equal(A.character.maxHp,13);
  assert.equal(A.character.spd,3);
  assert.equal(A.character.atk,2);
});

test('each character resolves at most two ATK cards per round; the third is discarded', () => {
  const room=createRoom('a','Alpha','2v2');
  const a=room.players[0],b=joinRoom(room,'b','Bravo'),c=joinRoom(room,'c','Charlie'),d=joinRoom(room,'d','Delta');
  for(const p of room.players)setReady(room,p.socketId,true);
  startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id],B=room.state.players[b.id],C=room.state.players[c.id],D=room.state.players[d.id];
  A.character.atk=3;A.character.spd=4;C.character.hp=20;C.character.maxHp=20;
  A.hand=[{id:'atk-1',type:'ATK'},{id:'atk-2',type:'ATK'},{id:'atk-3',type:'ATK'},{id:'a4',type:'DEF'},{id:'a5',type:'DEF'},{id:'a6',type:'DEF'}];
  for(const [ps,prefix] of [[B,'b'],[C,'c'],[D,'d']])ps.hand=Array.from({length:6},(_,i)=>({id:prefix+i,type:'SKILL'}));
  submitPlan(room,'a',{cards:['atk-1','atk-2','atk-3'],targets:{0:c.id,1:c.id,2:c.id}});
  submitPlan(room,'b',{cards:['b0','b1','b2']});
  submitPlan(room,'c',{cards:['c0','c1','c2']});
  submitPlan(room,'d',{cards:['d0','d1','d2']});
  assert.equal(C.character.hp,14);
  assert.equal(room.state.visuals.filter(v=>v.playerId===a.id&&v.type==='ATK').length,2);
  assert.ok(room.state.events.some(e=>e.includes('ATK thứ 3')&&e.includes('bị bỏ lượt')));
});

test('every race has at least 1 ATK before and after equipment recalculation without a weapon', () => {
  const { makeCharacter } = require('../src/game');
  for(let i=0;i<100;i++)assert.equal(makeCharacter({}).atk,1);
  const room=createRoom('a','Alpha','1v1'),a=room.players[0];
  joinRoom(room,'b','Beta');setReady(room,'a',true);setReady(room,'b',true);startGame(room,'a');
  const A=room.state.players[a.id];
  A.equipmentToArrange=[
    {id:'h1',type:'helmet',race:'human',tier:1},
    {id:'a1',type:'armor',race:'elf',tier:1},
    {id:'b1',type:'boots',race:'dwarf',tier:1}
  ];
  room.state.phase='equipment-arrange';
  arrangeEquipment(room,'a',{head:'h1',body:'a1',legs:'b1'});
  assert.equal(A.character.atk,1);
});


test('Dragon Long Uy reduces the selected opponent effective SPD by 1 for the current round only', () => {
  const room=createRoom('a','Alpha','1v1'),a=room.players[0],b=joinRoom(room,'b','Beta');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id],B=room.state.players[b.id];
  A.character.race='dragon';B.character.spd=3;B.character.hp=20;B.character.maxHp=20;
  A.hand=[{id:'dragon-skill',type:'SKILL'},{id:'a2',type:'DEF'},{id:'a3',type:'DEF'},{id:'a4',type:'DEF'},{id:'a5',type:'DEF'},{id:'a6',type:'DEF'}];
  B.hand=[{id:'b1',type:'ATK'},{id:'b2',type:'DEF'},{id:'b3',type:'DEF'},{id:'b4',type:'DEF'},{id:'b5',type:'DEF'},{id:'b6',type:'DEF'}];
  submitPlan(room,'a',{cards:['dragon-skill','a2','a3'],targets:{0:b.id}});
  submitPlan(room,'b',{cards:['b1','b2','b3'],targets:{0:a.id}});
  assert.equal(B.character.effects.dragonSlow,true);
  assert.equal(publicState(room).players.find(p=>p.id===b.id).character.spd,2);
  assert.ok(room.state.events.some(x=>x.includes('giảm 1 SPD')));
  room.state.phase='round-end';require('../src/game').nextRound(room,'a');
  assert.equal(B.character.effects.dragonSlow,false);
});

test('host can replay in the same room without changing room code or player roster', () => {
  const room=createRoom('a','Alpha','1v1'),code=room.code,a=room.players[0],b=joinRoom(room,'b','Beta');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  room.status='finished';room.state.phase='finished';room.state.winner=0;
  replayGame(room,'a');
  assert.equal(room.code,code);assert.equal(room.status,'lobby');assert.equal(room.state,null);
  assert.deepEqual(room.players.map(p=>p.id),[a.id,b.id]);assert.ok(room.players.every(p=>!p.ready));
  assert.throws(()=>replayGame(room,'b'),/chủ phòng/i);
});


test('healing items restore 2 HP, consume action slots, and are limited to two per match', () => {
  const room=createRoom('a','Alpha','1v1'),a=room.players[0],b=joinRoom(room,'b','Beta');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id];
  A.character.hp=5;A.character.maxHp=10;
  A.hand=[{id:'a1',type:'DEF'},{id:'a2',type:'DEF'},{id:'a3',type:'DEF'},{id:'a4',type:'DEF'},{id:'a5',type:'DEF'},{id:'a6',type:'DEF'}];
  room.state.players[b.id].hand=Array.from({length:6},(_,i)=>({id:'b'+i,type:'DEF'}));
  submitPlan(room,'a',{cards:['HEAL-1','HEAL-2','a1']});
  submitPlan(room,'b',{cards:['b0','b1','b2']});
  assert.equal(A.character.hp,9);
  assert.equal(A.healsUsed,2);
  assert.equal(publicState(room).players.find(p=>p.id===a.id).healsRemaining,0);
  assert.equal(room.state.visuals.filter(v=>v.type==='HEAL'&&v.playerId===a.id).length,2);
  assert.throws(()=>submitPlan(room,'a',{cards:['HEAL-1','a2','a3']}),/2 bình/i);
});

test('healing cannot be used at full HP', () => {
  const room=createRoom('a','Alpha','1v1'),a=room.players[0];joinRoom(room,'b','Beta');
  for(const p of room.players)setReady(room,p.socketId,true);startGame(room,'a');finishEquipmentDraft(room);
  const A=room.state.players[a.id];A.character.hp=A.character.maxHp;
  assert.throws(()=>submitPlan(room,'a',{cards:['HEAL-1','HEAL-2',A.hand[0].id]}),/HP đã đầy/i);
});


test('lethal reflect saves at 1 HP and returns the full hit once; nonlethal hits do not trigger it',()=>{
 const makeRoom=()=>{const room=createRoom('a','Alpha','1v1'),a=room.players[0],b=joinRoom(room,'b','Beta');for(const player of room.players)setReady(room,player.socketId,true);startGame(room,'a');finishEquipmentDraft(room);const A=room.state.players[a.id],B=room.state.players[b.id];A.character.atk=3;A.character.spd=5;A.character.hp=10;A.character.maxHp=10;B.character.hp=2;B.character.maxHp=10;B.character.spd=1;B.character.race='elf';B.character.effects.reflect=true;B.character.effects.reflectUsed=false;A.hand=[{id:'ra',type:'ATK'},{id:'ra2',type:'DEF'},{id:'ra3',type:'SKILL'},{id:'ra4',type:'LOCK'}];B.hand=[{id:'rb1',type:'SKILL'},{id:'rb2',type:'LOCK'},{id:'rb3',type:'DEF'},{id:'rb4',type:'ATK'}];return {room,a,b,A,B};};
 const lethal=makeRoom();submitPlan(lethal.room,'a',{cards:['ra','ra2','ra3'],targets:{0:lethal.b.id}});submitPlan(lethal.room,'b',{cards:['rb1','rb2','rb3'],targets:{1:lethal.a.id}});assert.equal(lethal.B.character.hp,1);assert.equal(lethal.A.character.hp,7);assert.equal(lethal.B.character.effects.reflectUsed,true);
 const normal=makeRoom();normal.B.character.hp=10;submitPlan(normal.room,'a',{cards:['ra','ra2','ra3'],targets:{0:normal.b.id}});submitPlan(normal.room,'b',{cards:['rb1','rb2','rb3'],targets:{1:normal.a.id}});assert.equal(normal.B.character.hp,7);assert.equal(normal.A.character.hp,10);
});

test('slowstrike delays only the ATK until after the opponent acts',()=>{
 const room=createRoom('a','Alpha','1v1'),a=room.players[0],b=joinRoom(room,'b','Beta');for(const player of room.players)setReady(room,player.socketId,true);startGame(room,'a');finishEquipmentDraft(room);const A=room.state.players[a.id],B=room.state.players[b.id];A.character.hp=1;A.character.maxHp=10;A.character.atk=5;A.character.spd=5;A.character.effects.slowstrike=true;B.character.hp=10;B.character.maxHp=10;B.character.atk=1;B.character.spd=1;A.hand=[{id:'sa',type:'ATK'},{id:'sa2',type:'DEF'},{id:'sa3',type:'SKILL'},{id:'sa4',type:'LOCK'}];B.hand=[{id:'sb1',type:'ATK'},{id:'sb2',type:'DEF'},{id:'sb3',type:'SKILL'},{id:'sb4',type:'LOCK'}];submitPlan(room,'a',{cards:['sa','sa2','sa3'],targets:{0:b.id}});submitPlan(room,'b',{cards:['sb1','sb2','sb3'],targets:{0:a.id}});assert.equal(A.alive,false);assert.equal(B.character.hp,10);
});


test('Disarm buff asks the dual-wielding opponent to choose which weapon to discard',()=>{
 const attackerLoadout={race:'human',equipped:{hand:{id:'disarm-sword',type:'weapon',name:'Kiếm giải giới',mainValue:3,lines:[{kind:'buff',code:'disarm',name:'vl bạn ơi bỏ kiếm xuống',desc:'Buộc đối thủ cầm hai vũ khí tự chọn bỏ một món.'} ]}}};
 const targetLoadout={race:'orc',equipped:{
  hand:{id:'main-weapon',type:'weapon',name:'Kiếm chính',mainValue:4,lines:[{kind:'buff',code:'dual',name:'Song vũ khí',desc:'Cho phép cầm vũ khí tay phụ.'}]},
  offhand:{id:'off-weapon',type:'weapon',name:'Kiếm phụ',mainValue:2}
 }};
 const room=createRoom('a','Alpha','1v1','Alpha',attackerLoadout),a=room.players[0],b=joinRoom(room,'b','Beta','Beta',targetLoadout);
 for(const p of room.players)setReady(room,p.socketId,true);
 startGame(room,'a');
 const A=room.state.players[a.id],B=room.state.players[b.id];
 assert.equal(room.state.phase,'disarm-choice');
 assert.equal(privateState(room,b.id).disarmChoice.length,2);
 assert.equal(privateState(room,a.id).disarmChoice,null);
 assert.throws(()=>chooseDisarmWeapon(room,'a','hand'),/không phải mục tiêu/i);
 const before=B.character.atk;
 chooseDisarmWeapon(room,'b','offhand');
 assert.equal(room.state.phase,'planning');
 assert.equal(B.character.gear.offhand,undefined);
 assert.equal(B.character.gear.hand.id,'main-weapon');
 assert.equal(B.character.atk,before-2);
 assert.ok(room.state.events.some(x=>x.includes('tự chọn bỏ Kiếm phụ')));
});

test('Disarm buff does not force a player with only one weapon to discard it',()=>{
 const attackerLoadout={race:'human',equipped:{hand:{id:'disarm-sword-2',type:'weapon',name:'Kiếm giải giới',mainValue:3,lines:[{kind:'buff',code:'disarm',name:'vl bạn ơi bỏ kiếm xuống'}]}}};
 const targetLoadout={race:'orc',equipped:{hand:{id:'single-weapon',type:'weapon',name:'Vũ khí duy nhất',mainValue:4}}};
 const room=createRoom('a','Alpha','1v1','Alpha',attackerLoadout),a=room.players[0],b=joinRoom(room,'b','Beta','Beta',targetLoadout);
 for(const p of room.players)setReady(room,p.socketId,true);
 startGame(room,'a');
 const B=room.state.players[b.id];
 assert.equal(room.state.phase,'planning');
 assert.equal(B.character.gear.hand.id,'single-weapon');
 assert.equal(B.character.atk,5);
});

test('when the target discards the main-hand weapon, the kept offhand weapon moves into the main hand',()=>{
 const attackerLoadout={race:'human',equipped:{hand:{id:'disarm-sword-3',type:'weapon',name:'Kiếm giải giới',mainValue:3,lines:[{kind:'buff',code:'disarm',name:'vl bạn ơi bỏ kiếm xuống'}]}}};
 const targetLoadout={race:'orc',equipped:{
  hand:{id:'main-weapon-2',type:'weapon',name:'Kiếm chính',mainValue:4,lines:[{kind:'buff',code:'dual',name:'Song vũ khí'}]},
  offhand:{id:'off-weapon-2',type:'weapon',name:'Kiếm phụ',mainValue:2}
 }};
 const room=createRoom('a','Alpha','1v1','Alpha',attackerLoadout),a=room.players[0],b=joinRoom(room,'b','Beta','Beta',targetLoadout);
 for(const p of room.players)setReady(room,p.socketId,true);
 startGame(room,'a');
 chooseDisarmWeapon(room,'b','hand');
 const B=room.state.players[b.id];
 assert.equal(B.character.gear.hand.id,'off-weapon-2');
 assert.equal(B.character.gear.offhand,undefined);
 assert.equal(B.character.atk,3);
});
