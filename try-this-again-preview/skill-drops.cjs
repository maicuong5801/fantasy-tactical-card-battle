'use strict';
// Independent rolls per defeated monster per participant. Each monster is processed once per wave.
function grantMonsterDrops(room,catalog,random,uuid,reward){
 if(room.mode==='pvp'||!room.battle)return;
 const checked=room.skillChecked||(room.skillChecked=new Set()),ids=catalog.learnedSkillIds,slots=['helmet','armor','boots','sword'];
 for(const monster of room.battle.fighters){if(!monster.monster||monster.hp>0||checked.has(monster.id))continue;checked.add(monster.id);
  for(const p of room.players){
   const skillChance=random(100),gearChance=random(100),source={serial:room.battleSerial,monster:monster.name};
   reward(room,p,{id:uuid(),gold:1,ore:0,forgeStone:0,items:[],goldDrop:source});
   if(skillChance<20&&ids.length){const id=ids[random(ids.length)];reward(room,p,{id:uuid(),gold:0,ore:0,forgeStone:0,items:[],skills:[{id,count:1}],skillDrop:source})}
   if(gearChance<25){const slot=slots[random(slots.length)],pool=slot==='sword'?catalog.weaponIds:catalog.armorIds;if(pool.length)reward(room,p,{id:uuid(),gold:0,ore:0,forgeStone:0,items:[{slot,item:pool[random(pool.length)],count:1}],gearDrop:source})}
  }
 }
}
module.exports={grantMonsterDrops};
