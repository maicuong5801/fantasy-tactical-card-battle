'use strict';
// One roll per defeated monster per participant; duplicate processing happens on receipt.
function grantSkillDrops(room,ids,random,uuid,reward){
 if(room.mode==='pvp'||!room.battle||!ids.length)return;
 const checked=room.skillChecked||(room.skillChecked=new Set());
 for(const monster of room.battle.fighters){if(!monster.monster||monster.hp>0||checked.has(monster.id))continue;checked.add(monster.id);
  for(const p of room.players){if(random(100)>=20)continue;const id=ids[random(ids.length)];reward(room,p,{id:uuid(),gold:0,ore:0,forgeStone:0,items:[],skills:[{id,count:1}],skillDrop:{serial:room.battleSerial,monster:monster.name}})}
 }
}
module.exports={grantSkillDrops};
