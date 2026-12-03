'use strict';
const crypto=require('node:crypto'),C=require('../adventure-core.cjs');
const COST=5,CHANCE=60,bad=(m,status=400)=>Object.assign(Error(m),{status});
const valid=(weapon,index)=>C.weaponIds.includes(weapon)&&Number.isInteger(index)&&index>=1&&index<=3;
function migrate(p){if(p?.inventory&&p.inventory.unlockedSkins==null){const u={};for(const [weapon,index] of Object.entries(p.build?.skins||{}))if(valid(weapon,index))u[weapon+':'+index]=1;p.inventory.unlockedSkins=u}return p}
function owned(p){return migrate(p)?.inventory?.unlockedSkins||{}}
function validate(p,old,allowed){const u=allowed||owned(old);p.inventory.unlockedSkins={...u};for(const [weapon,index] of Object.entries(p.build?.skins||{})){if(index===0&&C.weaponIds.includes(weapon))continue;if(!valid(weapon,index)||u[weapon+':'+index]!==1)throw bad('Ngoại trang chưa mở khóa.')}return p}
function forgeSkin(profile,body,rng=crypto.randomInt){if(!profile)throw bad('Chưa tạo chiến binh.');const {weapon,index}=body;if(!valid(weapon,index))throw bad('Ngoại trang không hợp lệ.');const p=migrate(JSON.parse(JSON.stringify(profile))),v=p.inventory,key=weapon+':'+index;if(v.unlockedSkins[key])throw bad('Ngoại trang đã mở khóa.');if(!Number.isSafeInteger(v.ore)||v.ore<COST)throw bad('Cần 5 quặng năng lượng lục.');v.ore-=COST;const success=rng(100)<CHANCE;if(success)v.unlockedSkins[key]=1;return {profile:p,success}}
module.exports={COST,CHANCE,migrate,owned,validate,forgeSkin};
