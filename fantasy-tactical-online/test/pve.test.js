'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const pve=require('../src/pve');

test('Dungeon has exactly three enemies on every floor with correct elite distribution',()=>{
 const expected=[[3,0],[3,0],[3,0],[1,2],[0,3]];
 for(let floor=1;floor<=5;floor++){
  const room=pve.createDungeonFloor(floor),normal=room.enemies.filter(x=>x.kind==='normal'),elite=room.enemies.filter(x=>x.kind==='elite');
  assert.equal(room.enemies.length,3);assert.equal(normal.length,expected[floor-1][0]);assert.equal(elite.length,expected[floor-1][1]);
  assert.ok(normal.every(x=>x.hp===10&&x.atk===1&&x.spd===2));
  assert.ok(elite.every(x=>x.hp===13&&x.atk===2&&x.spd===2));
 }
});

test('Dungeon reward progression is 30, 40, 50, 60, then 80 gold with tiered loot on floors 4 and 5',()=>{
 const expected=[30,40,50,60,80];
 for(let floor=1;floor<=5;floor++){
  const room=pve.createDungeonFloor(floor);
  assert.equal(room.goldReward,expected[floor-1]);
  assert.equal(room.lootTier,floor===4?'gold':floor===5?'red':null);
 }
});

test('Dungeon victory creates and claims the configured gold reward on every floor',()=>{
 const expected=[30,40,50,60,80];
 for(let floor=1;floor<=5;floor++){
  const b=pve.createBattle({kind:'dungeon',floor,players:[{id:'p1',character:{hp:100,maxHp:100,atk:1,spd:2,race:'human'}}]});
  for(const enemy of b.enemies){enemy.hp=0;enemy.alive=false;}
  const last=b.enemies[b.enemies.length-1];last.hp=1;last.alive=true;
  const result=pve.resolveTurn(b,[{playerId:'p1',actions:[{type:'ATK',targetId:last.id},{type:'DEF'},{type:'LOCK'}]}]);
  assert.equal(result.status,'finished');
  assert.equal(b.reward.gold,expected[floor-1]);
  assert.equal(pve.claimDungeonReward(b,'p1').gold,expected[floor-1]);
 }
});

test('Boss phase thresholds are inclusive at 50 and 20 percent',()=>{
 const b=pve.createBoss();assert.equal(b.hp,200);assert.equal(b.maxHp,200);b.hp=101;assert.equal(pve.bossPhase(b),1);b.hp=100;assert.equal(pve.bossPhase(b),2);b.hp=41;assert.equal(pve.bossPhase(b),2);b.hp=40;assert.equal(pve.bossPhase(b),3);
});
test('Boss phase one carries its two-ATK-then-SKILL card cycle',()=>{
 const b=pve.createBoss();assert.deepEqual(pve.bossActions(b),['ATK','ATK']);assert.deepEqual(pve.bossActions(b),['SKILL','ATK']);
});
test('Boss phase three always uses two skills',()=>{
 const b=pve.createBoss();b.hp=10;assert.deepEqual(pve.bossActions(b),['SKILL','SKILL']);assert.deepEqual(pve.bossActions(b),['SKILL','SKILL']);
});
test('Boss kill awards three red equipment items to every participant; claims are retry-safe',()=>{
 const b=pve.createBattle({kind:'boss',players:[{id:'p1',name:'One'},{id:'p2',name:'Two'}]});
 b.enemies[0].hp=1;
 const result=pve.resolveTurn(b,[
  {playerId:'p1',actions:[{type:'ATK',targetId:b.enemies[0].id},{type:'DEF'},{type:'LOCK'}]},
  {playerId:'p2',actions:[{type:'ATK',targetId:b.enemies[0].id},{type:'DEF'},{type:'LOCK'}]}
 ]);
 assert.equal(result.status,'finished');assert.equal(b.reward.bossDefeated,true);
 for(const player of b.reward.players){assert.equal(player.loot.length,3);assert.ok(player.loot.every(item=>item.tier==='red'));}
 const first=pve.claimBossReward(b,'p1');assert.equal(first.loot.length,3);assert.equal(first.alreadyClaimed,false);
 const retry=pve.claimBossReward(b,'p1');assert.equal(retry.alreadyClaimed,true);assert.deepEqual(retry.loot,first.loot);
 assert.equal(pve.claimBossReward(b,'p2').loot.length,3);
});
test('Boss wipe does not award red equipment',()=>{
 const b=pve.createBattle({kind:'boss',players:[{id:'p1',name:'One'}]});
 b.status='finished';b.reward={bossDefeated:false,players:[{playerId:'p1',damage:5,gold:5,loot:[]}]};
 assert.deepEqual(pve.claimBossReward(b,'p1').loot,[]);
});
test('Dungeon floor four and five produce gold and gold/red random equipment tiers',()=>{
 const f4=pve.createBattle({kind:'dungeon',floor:4,players:[{id:'p'}]});f4.status='finished';f4.enemies.forEach(x=>x.alive=false);f4.reward={gold:pve.DUNGEON[4].gold,lootTier:pve.DUNGEON[4].loot};
 const r4=pve.claimDungeonReward(f4,'p');assert.equal(r4.gold,60);assert.equal(r4.loot.tier,'gold');
 const f5=pve.createBattle({kind:'dungeon',floor:5,players:[{id:'p'}]});f5.status='finished';f5.enemies.forEach(x=>x.alive=false);f5.reward={gold:80,lootTier:'red'};
 const r5=pve.claimDungeonReward(f5,'p');assert.equal(r5.gold,80);assert.equal(r5.loot.tier,'red');
 const retry=pve.claimDungeonReward(f4,'p');assert.equal(retry.gold,60);assert.equal(retry.loot.id,r4.loot.id);assert.equal(retry.alreadyClaimed,true);
});

test('Dungeon gold and red loot always contain two valid stat lines',()=>{
 const old=Math.random;
 try{
  for(const tier of ['gold','red']){
   for(let i=0;i<100;i++){
    const item=pve.randomLoot(tier);
    assert.equal(item.tier,tier);
    assert.equal(item.lines.length,2);
    assert.equal(item.lines[0].kind,'buff');
    assert.ok(item.lines.every(line=>['buff','debuff'].includes(line.kind)));
    assert.ok(item.lines.every(line=>line.name&&line.desc&&line.code));
    assert.notEqual(item.lines[0].name,item.lines[1].name);
    if(item.type==='weapon')assert.notEqual(item.lines[0].code,'unarmed');
   }
  }
 }finally{Math.random=old;}
});

test('Boss phase two cycles two ATK+SKILL rounds followed by two SKILL actions',()=>{
 const b=pve.createBoss();b.hp=25;
 assert.deepEqual(pve.bossActions(b),['ATK','SKILL']);
 assert.deepEqual(pve.bossActions(b),['ATK','SKILL']);
 assert.deepEqual(pve.bossActions(b),['SKILL','SKILL']);
});

test('Normal and elite enemy AI follow their assigned card frequencies',()=>{
 const old=Math.random;
 try{
  Math.random=()=>0;
  assert.deepEqual(pve.enemyActions(pve.createDungeonFloor(1).enemies[0]),['SKILL','ATK','ATK']);
  assert.deepEqual(pve.enemyActions(pve.createDungeonFloor(4).enemies.find(x=>x.kind==='elite')),['ATK','ATK','SKILL']);
  Math.random=()=>0.5;
  assert.deepEqual(pve.enemyActions(pve.createDungeonFloor(1).enemies[0]),['ATK','ATK','ATK']);
 }finally{Math.random=old;}
});
test('Boss fire breath deals five AOE damage and is not blocked by DEF',()=>{
 const b=pve.createBattle({kind:'boss',players:[{id:'p1',character:{hp:10,maxHp:10,atk:1,spd:2,race:'orc'}}]});
 b.enemies[0].hp=10;
 const result=pve.resolveTurn(b,[{playerId:'p1',actions:[{type:'DEF'},{type:'SKILL'},{type:'LOCK'}]}]);
 assert.equal(result.events.filter(x=>x.type==='AOE').reduce((n,x)=>n+x.damage,0),10);
 assert.equal(b.members[0].character.hp,0);
});
test('Boss gold reward counts actual HP removed, not overkill damage',()=>{
 const b=pve.createBattle({kind:'boss',players:[{id:'p1',character:{hp:100,maxHp:100,atk:5,spd:2,race:'human'}}]});
 b.enemies[0].hp=2;
 pve.resolveTurn(b,[{playerId:'p1',actions:[{type:'ATK',targetId:b.enemies[0].id},{type:'DEF'},{type:'LOCK'}]}]);
 assert.equal(b.reward.players[0].damage,2);
 assert.equal(b.reward.players[0].gold,2);
});


test('PvE combat emits visual-ready HP snapshots and DEF/LOCK action events',()=>{
 const old=Math.random;
 try{
  Math.random=()=>0.5;
  const b=pve.createBattle({kind:'dungeon',floor:1,players:[{id:'p1',character:{hp:20,maxHp:20,atk:2,spd:2,race:'human'}}]});
  const enemy=b.enemies[0];
  const result=pve.resolveTurn(b,[{playerId:'p1',actions:[{type:'ATK',targetId:enemy.id},{type:'DEF'},{type:'LOCK'}]}]);
  const attack=result.events.find(e=>e.type==='ATK'&&e.source==='p1');
  assert.equal(attack.damage,2);
  assert.equal(attack.hpBefore,10);
  assert.equal(attack.hpAfter,8);
  assert.ok(result.events.some(e=>e.type==='DEF'&&e.source==='p1'));
  assert.ok(result.events.some(e=>e.type==='LOCK'&&e.source==='p1'));
  assert.ok(result.events.filter(e=>e.type==='ATK'&&e.source!=='p1').every(e=>Number.isFinite(e.hpBefore)&&Number.isFinite(e.hpAfter)));
  const blocked=result.events.find(e=>e.type==='ATK'&&e.source!=='p1'&&e.blockedByDef);
  assert.ok(blocked);
  assert.equal(blocked.hpBefore,blocked.hpAfter);
 }finally{Math.random=old;}
});

test('Boss AOE visual events include cast cues and exact HP transitions',()=>{
 const b=pve.createBattle({kind:'boss',players:[{id:'p1',character:{hp:100,maxHp:100,atk:1,spd:2,race:'human'}}]});
 b.enemies[0].hp=10;
 const result=pve.resolveTurn(b,[{playerId:'p1',actions:[{type:'DEF'},{type:'SKILL'},{type:'LOCK'}]}]);
 const aoe=result.events.filter(e=>e.type==='AOE');
 assert.equal(aoe.length,2);
 assert.deepEqual(aoe.map(e=>[e.hpBefore,e.hpAfter]),[[100,95],[95,90]]);
 assert.ok(result.events.some(e=>e.type==='SKILL'&&e.source===b.enemies[0].id));
});


test('PvE lethal reflect saves at 1 HP and reflects the full hit',()=>{
 const old=Math.random;Math.random=()=>0.5;
 try{const b=pve.createBattle({kind:'dungeon',floor:1,players:[{id:'p1',character:{hp:1,maxHp:10,atk:1,spd:2,race:'human',gear:{head:{type:'helmet',lines:[{kind:'buff',code:'reflect'}]}}}}]});const enemy=b.enemies[0];enemy.kind='elite';enemy.atk=3;enemy.hp=3;for(const other of b.enemies.slice(1)){other.alive=false;other.hp=0;}const result=pve.resolveTurn(b,[{playerId:'p1',actions:[{type:'SKILL'},{type:'DEF'},{type:'LOCK'}]}]);assert.equal(b.members[0].character.hp,1);assert.equal(enemy.hp,0);assert.ok(result.events.some(e=>e.type==='REFLECT'&&e.damage===3));}finally{Math.random=old;}
});

test('PvE guard reduces boss AOE damage by one per hit',()=>{
 const b=pve.createBattle({kind:'boss',players:[{id:'p1',character:{hp:20,maxHp:20,atk:1,spd:2,race:'human',gear:{head:{type:'helmet',lines:[{kind:'buff',code:'guard'}]}}}}]});b.enemies[0].hp=10;const result=pve.resolveTurn(b,[{playerId:'p1',actions:[{type:'SKILL'},{type:'DEF'},{type:'LOCK'}]}]);const aoe=result.events.filter(e=>e.type==='AOE');assert.equal(aoe.length,2);assert.ok(aoe.every(e=>e.damage===4));assert.equal(b.members[0].character.hp,12);
});

test('PvE equalize, poison and intimidated apply their start-of-battle conditions',()=>{
 const b=pve.createBattle({kind:'boss',players:[{id:'p1',character:{hp:5,maxHp:10,atk:1,spd:2,race:'human',gear:{head:{type:'helmet',lines:[{kind:'buff',code:'equalize'},{kind:'buff',code:'poison'}]},body:{type:'armor',lines:[{kind:'debuff',code:'intimidated'}]}}}}]});assert.equal(b.members[0].character.atk,4);assert.equal(b.enemies[0].hp,48);assert.equal(b.members[0].character.hp,4);
});

test('PvE slowstrike ATK is skipped if an enemy defeats the player first',()=>{
 const old=Math.random;Math.random=()=>0.5;
 try{const b=pve.createBattle({kind:'dungeon',floor:1,players:[{id:'p1',character:{hp:1,maxHp:10,atk:5,spd:2,race:'human',gear:{head:{type:'helmet',lines:[{kind:'debuff',code:'slowstrike'}]}}}}]});const enemy=b.enemies[0];enemy.atk=1;for(const other of b.enemies.slice(1)){other.alive=false;other.hp=0;}const result=pve.resolveTurn(b,[{playerId:'p1',actions:[{type:'ATK',targetId:enemy.id},{type:'DEF'},{type:'LOCK'}]}]);assert.equal(b.members[0].alive,false);assert.equal(enemy.hp,10);assert.ok(!result.events.some(e=>e.type==='ATK'&&e.source==='p1'));}finally{Math.random=old;}
});
