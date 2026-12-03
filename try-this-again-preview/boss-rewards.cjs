'use strict';
// Rewards are calculated from the server's terminal battle state, never a client-supplied percentage.
function coinsFor(hp,maxHP,winner){
 if(!Number.isSafeInteger(maxHP)||maxHP<=0||!Number.isFinite(hp))return 0;
 const dealt=Math.max(0,Math.min(maxHP,maxHP-hp));
 if(winner===0&&hp<=0)return 10;
 if(winner===null)return 0;
 if(dealt*100>=maxHP*90)return 3;
 if(dealt*100>=maxHP*75)return 2;
 if(dealt*100>=maxHP*50)return 1;
 return 0;
}
function grantBossCoins(room,uuid,reward){
 if(room.mode!=='boss'||room.bossCoinsGranted||room.battle?.winner==null)return;
 const boss=room.battle.fighters.find(f=>f.monster==='abyssBoss');
 if(!boss)return;
 room.bossCoinsGranted=true;
 const amount=coinsFor(boss.hp,boss.total.HP,room.battle.winner);
 if(!amount)return;
 for(const p of room.players)reward(room,p,{id:uuid(),bossCoins:amount,items:[],bossReward:{serial:room.battleSerial,monster:boss.name,hp:boss.hp,maxHP:boss.total.HP,winner:room.battle.winner}});
}
module.exports={coinsFor,grantBossCoins};
