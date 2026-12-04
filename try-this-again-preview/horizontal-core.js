// Adventure 025: original engine, browser adapter only.
const TTACore=((catalog)=>{
const module={exports:{}};
const require=(p)=>{if(p==='node:fs')return {readFileSync:()=>''};if(p==='node:vm')return {runInNewContext:()=>catalog};if(p==='node:crypto')return {randomInt:n=>{if(!Number.isSafeInteger(n)||n<=0)throw Error('RNG bounds');let u=new Uint32Array(1),limit=Math.floor(4294967296/n)*n;do{crypto.getRandomValues(u)}while(u[0]>=limit);return u[0]%n}};throw Error('Unexpected module '+p)};
const __dirname='.';
// Authoritative turn resolution for Adventure 009, based on Combat 007.4.
const fs=require('node:fs'),vm=require('node:vm');
const CharacterSkillCatalog=vm.runInNewContext(fs.readFileSync(__dirname+'/character-skills.js','utf8')+'\nCharacterSkillCatalog');
const {classes,learned}=CharacterSkillCatalog;
const H='HP',A='ATK',M='S.ATK',P='DEF',Q='S.DEF',S='SPD';
const attack={id:'attack',name:'Tấn công',cost:0},recover={id:'recover',name:'Điều tức',cost:0};
const attributeKeys=['HP','ATK','DEF','S.ATK','S.DEF','SPD'],attributeCaps=[10,10,10,10,10,8],pointBudget=25,loadLimit=20,gearSlots=['helmet','armor','boots','sword'];
const armorWeight={leather:[1,2,1],iron:[2,3,2],steel:[3,4,2],darksteel:[4,5,3],mithril:[1,3,1],dragon:[2,4,2],ancientaxe:[2,4,2],reed:[1,2,1],ronin:[1,2,1],redlion:[3,4,2]};
const weaponWeight={dagger:1,club:1,katana:2,sword:2,bow:2,sabre:3,wand:3,staff:3,pike:4,spear:4,hammer:4,scythe:4,greatsword:5};
const rollRules={helmet:{caps:{HP:8,DEF:2,'S.DEF':2},budget:5},armor:{caps:{HP:12,DEF:3,'S.DEF':3},budget:7},boots:{caps:{DEF:1,'S.DEF':1,SPD:2},budget:3},sword:{caps:{ATK:6,'S.ATK':6},budget:6}};
const classNames={sword:['Thánh kiếm sư','Kiếm sĩ','Ma kiếm sư'],greatsword:['Thánh chiến sĩ','Trọng kiếm sĩ','Ma chiến sĩ'],hammer:['Tế tư','Cuồng chiến sĩ','Ma chùy sư'],dagger:['Y sư','Sát thủ','Ma sát thủ'],sabre:['Hộ sinh giả','Đao khách','Ma đao sư'],club:['Tu sĩ','Võ sĩ','Chú thuật sư'],katana:['Linh kiếm sư','Samurai','Quỷ kiếm sư'],wand:['Mục sư','Chiến pháp sư','Pháp sư'],scythe:['Sinh mệnh sứ','Đoạt mệnh giả','Tử thần'],pike:['Thánh thương sư','Thương sĩ','Ma thương sư'],spear:['Thánh vệ','Giáo binh','Ma giáo sĩ'],staff:['Thiền sư','Võ tăng','Linh thuật sư'],bow:['Linh cung sư','Cung thủ','Ma cung thủ']};

function getClass(points,w,previous){
 if(!w)return {name:'Chiến binh sơ khai',reason:'Chưa trang bị vũ khí.',role:null,w:null};
 const keys=w==='greatsword'?['HP','ATK','S.ATK','DEF','S.DEF']:['HP','ATK','S.ATK'];
 const highest=Math.max(...keys.map(k=>points[k])),ties=keys.filter(k=>points[k]===highest);
 if(highest===0)return {name:'Chiến binh sơ khai',reason:'Cộng điểm vào thuộc tính định nghề.',role:null,w};
 const role=ties.length===1?ties[0]:(previous&&previous.w===w&&ties.includes(previous.role)?previous.role:null);
 if(!role)return {name:'Chiến binh sơ khai',reason:'Đồng điểm: '+ties.join(' / ')+'. Cần một thuộc tính nổi trội.',role:null,w};
 const name=role==='DEF'?'Tank vật lý':role==='S.DEF'?'Tank phép':classNames[w][['HP','ATK','S.ATK'].indexOf(role)];
 return {name,role,w,reason:role+' nổi trội ('+points[role]+')'+(ties.length>1?' · giữ nghề hiện tại khi đồng điểm':'')+(w==='greatsword'?' · Trọng kiếm':'')};
}

const armorIds=Object.keys(armorWeight),weaponIds=Object.keys(weaponWeight),raceNames=['Nhân tộc','Elf','Người lùn','Orc','Ma tộc','Long tộc'];
function rollBudget(slot,id){const n=rollRules[slot].budget;return slot==='sword'?n:['leather','reed','ronin'].includes(id)?Math.max(1,Math.floor(n/3)):id==='iron'?Math.max(1,Math.floor(n/2)):n}
function starter(){return {version:1,race:0,attr:{HP:6,ATK:9,DEF:3,'S.ATK':0,'S.DEF':1,SPD:6},equipped:{helmet:true,armor:true,boots:true,sword:true},armor:{helmet:'leather',armor:'leather',boots:'leather'},weapon:'sword',skins:{},rolls:[['sword:sword',{ATK:6,'S.ATK':0}],['helmet:leather',{HP:2,DEF:0,'S.DEF':0}],['armor:leather',{HP:2,DEF:1,'S.DEF':0}],['boots:leather',{DEF:0,'S.DEF':0,SPD:1}]],learned:''}}
function validateBuild(input){const v=input&&input.version===1?input:starter();const attr={};let sum=0;for(let i=0;i<attributeKeys.length;i++){const k=attributeKeys[i],n=v.attr?.[k];if(!Number.isInteger(n)||n<0||n>attributeCaps[i])throw Error('Chỉ số không hợp lệ');attr[k]=n;sum+=n}if(sum>pointBudget)throw Error('Vượt 25 điểm');
 const race=Number(v.race);if(!Number.isInteger(race)||race<0||race>5)throw Error('Chủng tộc không hợp lệ');const weapon=v.weapon;if(!weaponIds.includes(weapon))throw Error('Vũ khí không hợp lệ');
 const flags={},armor={},rolls=[],bonus=Object.fromEntries(attributeKeys.map(k=>[k,0]));let load=0;
 for(const slot of gearSlots){flags[slot]=!!v.equipped?.[slot];let id=slot==='sword'?weapon:v.armor?.[slot];if(slot!=='sword'){if(!armorIds.includes(id))throw Error('Giáp không hợp lệ');armor[slot]=id}if(!flags[slot])continue;load+=slot==='sword'?weaponWeight[id]:armorWeight[id][gearSlots.indexOf(slot)];const raw=Array.isArray(v.rolls)?v.rolls.find(e=>Array.isArray(e)&&e[0]===slot+':'+id)?.[1]:null;const row={};let cost=0;for(const [k,cap] of Object.entries(rollRules[slot].caps)){const n=raw?.[k]??0;if(!Number.isInteger(n)||n<0||n>cap||(k===H&&n%2))throw Error('Roll không hợp lệ');row[k]=n;cost+=n/(k===H?2:1);bonus[k]+=n}if(cost>rollBudget(slot,id))throw Error('Vượt ngân sách roll');rolls.push([slot+':'+id,row])}
 if(load>20)throw Error('Vượt tải trọng');const total=Object.fromEntries(attributeKeys.map(k=>[k,attr[k]+bonus[k]]));total.HP=10+attr.HP*2+bonus.HP;total.SPD=Math.max(1,2+attr.SPD+bonus.SPD-Math.max(0,load-10));const job=getClass(attr,flags.sword?weapon:null,null);const skin={};for(const id of weaponIds){const n=v.skins?.[id];if(Number.isInteger(n)&&n>=0&&n<=3)skin[id]=n}
 return {build:{version:1,race,attr,equipped:flags,armor,weapon,skins:skin,rolls,learned:learned.has(v.learned)?v.learned:''},name:raceNames[race],job:job.name,role:job.role,total,load};
}
function fighter(id,side,info){return {id,side,...info,total:{...info.total},hp:info.total.HP,energy:2,shield:0,shieldUntil:0,buffs:[],dots:[],hots:[],count:0,used:new Set(),once:new Set(),learned:info.build?.learned||'',lastAttackRound:0,immune:0,reflect:0,counter:0,guard:0,guardUntil:0}}
const BOSS_STATS=Object.freeze({HP:140,ATK:20,DEF:8,'S.ATK':0,'S.DEF':8,SPD:2});
function mob(id,type,level,mode){if(type==='abyssBoss')return fighter(id,1,{monster:type,name:'Khô Lâu Vực Sâu',job:'Khô Lâu Vực Sâu',role:A,total:BOSS_STATS});const names={slime:'Slime',spider:'Nhện',skeleton:'Khô lâu Rapier'},n=type==='slime'?0:type==='spider'?1:2;const easy=mode==='tower'&&level<=4;
 const hp=mode==='tower'?(easy?[0,4,6,6,8][level]:14+(level-5)*3):6+Math.min(2,Math.floor(level/8)*2)+n*2;
 const atk=mode==='tower'?(easy?1:3+Math.floor((level-5)/2)):1;
 return fighter(id,1,{monster:type,name:names[type],job:names[type],role:A,total:{HP:hp,ATK:atk,DEF:easy?0:mode==='dungeon'?1:1+Math.floor(level/5),'S.ATK':0,'S.DEF':easy?0:1,SPD:1+n+(mode==='tower'?Math.floor(level/8):Math.min(2,Math.floor(level/8)))}})}
function makeBattle(players,mode,level,types){const fighters=players.map((p,i)=>fighter(p.id,mode==='pvp'?p.side:0,p.info));if(mode!=='pvp')for(let i=0;i<types.length;i++)fighters.push(mob('m'+i,types[i],level,mode));for(const f of fighters)if(f.job==='Thánh vệ'){f.shield=Math.floor(f.total.HP*.1);f.shieldUntil=3;f.shieldReceived=1}return {fighters,round:1,events:[],winner:null,version:0}}
function statusList(f,round){const out=[];if(!f.hp)return out;const add=(label,bad,until,received,start=round)=>{if(Number.isFinite(until)&&until>=round)out.push({label,bad,received:Math.max(1,received||round),remaining:Math.max(0,until-Math.max(round,start)+1),pending:start>round})};const strongest=new Map();for(const z of f.buffs){if(z.until<round)continue;const key=z.key+':'+Math.sign(z.value),old=strongest.get(key);if(!old||Math.abs(z.value)>Math.abs(old.value)||Math.abs(z.value)===Math.abs(old.value)&&z.until>old.until)strongest.set(key,z)}for(const z of strongest.values())add(z.key+(z.value>0?'+':'')+z.value,z.value<0,z.until,z.received);if(f.shield>0)add('Khiên '+f.shield+' HP',false,f.shieldUntil,f.shieldReceived);if(f.guard>0)add('Giảm '+Math.round(f.guard*100)+'% '+(f.guardType||'ST'),false,f.guardUntil,f.guardReceived);if(f.reflect>0&&f.guard>0)add('Phản phép '+Math.round(f.reflect*100)+'%',false,f.guardUntil,f.guardReceived);if(f.counter>0)add('Phản kích '+f.counter+'%',false,f.counterUntil,f.counterReceived);if(f.immune>=round)add('Miễn debuff',false,f.immune,f.immuneReceived);if(f.sealUntil>=round)add('Phong ấn',true,f.sealUntil,f.sealReceived);if(f.healDown>0)add('Hồi máu −'+Math.round(f.healDown*100)+'%',true,f.healDownUntil,f.healDownReceived);for(const z of f.dots)add('Độc −'+z.n+' HP',true,z.until,z.start-1,z.start);for(const z of f.hots)add('Hồi '+Math.round(z.n*10)/10+'% HP',false,z.until,z.start-1,z.start);return out}
function snapshot(f,round){return {id:f.id,side:f.side,monster:f.monster||null,build:f.build||null,name:f.name,job:f.job,total:f.total,hp:f.hp,energy:f.energy,shield:f.shield,statuses:statusList(f,round)}}
function view(b){return {round:b.round,winner:b.winner,fighters:b.fighters.map(f=>snapshot(f,b.round)),events:b.events,version:b.version}}
function engine(b,random=require('node:crypto').randomInt){
 let round=b.round,fighters=b.fighters,logs=[],losses=[],events=[];
 function log(t){logs.push(t)}
 const stage={damage(i,n,absorbed){if(i>=0)losses.push({id:fighters[i].id,amount:n,absorbed})}};
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),pct=f=>f.hp/f.total.HP;
function skillFor(f){if(f.monster==='abyssBoss')return {id:'class',name:'Địa Chấn Vực Sâu',cost:6,effect:{coef:200,type:A,aoe:true}};return classes.get(f.job)||null}
function action(f,id){if(id==='attack')return {...attack,...(f.monster==='abyssBoss'?{name:'Đập một tay'}:{}),effect:{coef:100,type:f.role===M?M:A}};if(id==='recover')return recover;if(id==='class')return skillFor(f);if(id===f.learned)return learned.get(id);return null}
function stat(f,k){let bonus=0,malus=0;for(const b of f.buffs){if(b.key===k&&b.until>=round){if(b.value>0)bonus=Math.max(bonus,b.value);else malus=Math.min(malus,b.value)}}let p=0;const j=f.job;if((j==='Thánh chiến sĩ'&&k===Q)||(j==='Giáo binh'&&(k===P||k===Q))||(j==='Linh kiếm sư'&&k===S)||(j==='Võ tăng'&&(k===A||k===P))||(j==='Ma cung thủ'&&(k===M||k===S)))p=1;if((j==='Tank vật lý'&&k===P)||(j==='Tank phép'&&k===Q)||(j==='Cuồng chiến sĩ'&&k===A&&pct(f)<.3)||(j==='Quỷ kiếm sư'&&k===M&&pct(f)<.3))p=2;return Math.max(k===S?1:0,(f.total[k]||0)+bonus+malus+p)}
function hasDown(f,k){return f.buffs.some(b=>b.value<0&&(!k||b.key===k)&&b.until>=round)}
function addBuff(f,tuple,negative=false){if(!tuple)return;const [key,val,dur]=tuple;if(negative){if(f.immune>=round){f.immune=0;log(f.job+' miễn nhiễm debuff');return}if(f.job==='Tu sĩ'&&!f.once.has('calm')){f.once.add('calm');log('Tâm tĩnh vô hiệu debuff');return}}f.buffs.push({key,value:negative?-val:val,until:round+dur-1,received:round});log(f.job+' '+(negative?'−':'+')+val+' '+key+' ('+dur+' lượt)')}
function heal(f,n,bonus=0){if(!f.hp)return 0;const mod=f.healDownUntil>=round?f.healDown:0;const value=Math.max(0,Math.floor((n+bonus)*(1-mod))),old=f.hp;f.hp=Math.min(f.total.HP,f.hp+value);if(f.hp>old)log(f.job+' hồi '+(f.hp-old)+' HP');return f.hp-old}
function shield(f,n){const v=Math.min(Math.floor(f.total.HP*.3),Math.floor(f.total.HP*n/100));if(v>=f.shield){f.shield=v;f.shieldUntil=round+2;f.shieldReceived=round}log(f.job+' · lá chắn '+f.shield)}
function roundDamage(n){return n>0?Math.max(1,Math.round(n)):0}
function harm(t,n){const old=t.hp,absorbed=Math.min(t.shield,n);t.shield-=absorbed;t.hp=Math.max(0,t.hp-(n-absorbed));stage.damage(fighters.indexOf(t),old-t.hp,absorbed);log(t.job+' nhận '+n+' sát thương'+(absorbed?' · chắn '+absorbed:''));if(t.hp>0&&t.job==='Thánh kiếm sư'&&pct(t)<.5&&!t.once.has('grace')){t.once.add('grace');heal(t,2)}return {hp:old-t.hp,absorbed}}
function coefficient(f,t,e){if(!e||!e.coef)return 0;let n=e.coef;if(e.rage)n=110+40*(1-pct(f));if(e.execute&&pct(t)<.3)n=150;if(e.fast&&stat(f,S)>stat(t,S))n=150;return n}
function multiplier(f,t,a){const j=f.job,normal=a.id==='attack',n=f.count;let m=1;if(normal){if(j==='Kiếm sĩ'&&n%3===0)m*=1.2;if(j==='Trọng kiếm sĩ'&&n===1)m*=1.2;if(j==='Sát thủ'&&n===1&&stat(f,S)>stat(t,S))m*=1.2;if(j==='Đao khách'&&f.lastAttackRound===round-1)m*=1.15;if(j==='Samurai'&&stat(f,S)>stat(t,S))m*=1.1;if(j==='Ma thương sư'&&n%3===0)m*=1.2;if(j==='Cung thủ'&&n%3===0)m*=1.25}if(j==='Ma kiếm sư'&&hasDown(t,Q))m*=1.15;if(j==='Ma sát thủ'&&a.effect.type===M&&t.dots.some(x=>x.until>=round))m*=1.15;if(j==='Ma đao sư'&&a.effect.type===M&&pct(f)<.5)m*=1.15;if(j==='Chú thuật sư'&&hasDown(t,S))m*=1.15;if(j==='Tử thần'&&pct(t)<.2)m*=1.2;if(j==='Ma giáo sĩ'&&t.sealUntil>=round)m*=1.15;return m}
function damage(f,t,a,coef){if(coef<=0)return 0;const e=a.effect,type=e.type||A,def=stat(t,type===M?Q:P),pierce=e.pierce||(a.id==='attack'&&f.job==='Thương sĩ'?.1:0),guard=t.guardUntil>=round&&(!t.guardType||t.guardType===type)?t.guard:0;return roundDamage(stat(f,type)*coef/100*.5*10/(10+def*(1-pierce))*multiplier(f,t,a)*(1-guard))}
function canUse(f,a,energy=f.energy,used=f.used){if(!a||f.hp<=0)return false;if(a.id==='attack'||a.id==='recover')return true;return !used.has(a.id)&&energy>=a.cost&&!(a.effect.once&&f.once.has(a.id))&&!(a.effect.lowOnly&&pct(f)>=.3)}
function budget(f,list){let e=f.energy,used=new Set();for(const id of list){const a=action(f,id);if(!canUse(f,a,e,used))return null;if(id==='recover')e=Math.min(6,e+1);else if(id!=='attack'){e-=a.cost;used.add(id)}}return e}
function pay(f,a){if(!canUse(f,a)||((a.id!=='attack'&&a.id!=='recover')&&f.sealUntil>=round))return false;if(a.id!=='attack'&&a.id!=='recover'){f.energy-=a.cost;f.used.add(a.id);if(a.effect.once)f.once.add(a.id)}if(a.id==='attack')f.count++;return true}
function cleanse(f){const idx=f.buffs.findIndex(b=>b.value<0);if(idx>=0)f.buffs.splice(idx,1);else if(f.dots.length)f.dots.shift();else if(f.sealUntil>=round)f.sealUntil=0;else f.healDownUntil=0}
function effects(f,t,a,hit=true){const e=a.effect||{};if(a.id==='recover'){f.energy=Math.min(6,f.energy+1);f.recoveries=(f.recoveries||0)+1;log(f.job+' Điều tức · +1 NL (tối đa 6)');if(f.job==='Chiến pháp sư')addBuff(f,[A,1,2]);if(f.job==='Linh thuật sư')addBuff(f,[M,1,2]);if(f.job==='Thiền sư')heal(f,1);if(f.job==='Sinh mệnh sứ'&&f.recoveries%2===0)heal(f,2);return}
if(e.self||e.selfPct)harm(f,roundDamage(e.self||f.total.HP*e.selfPct/100));
if(!f.hp)return;
const extra=a.id!=='attack'&&a.id!=='class',pen=extra&&f.role!==H?5:0;
if(e.heal){let bonus=0;if(f.job==='Mục sư')bonus++;if(f.job==='Tế tư'&&!extra&&pct(f)<.5)bonus++;if(f.job==='Thánh thương sư'&&hasDown(f))bonus++;if(f.job==='Linh cung sư'&&!extra&&!f.once.has('vital')){f.once.add('vital');bonus+=2}const healed=heal(f,Math.max(1,Math.floor(f.total.HP*Math.max(0,e.heal-pen)/100)),bonus);if(healed&&f.job==='Hộ sinh giả')heal(f,1)}
if(e.hot){const [n,d]=e.hot;f.hots.push({n:Math.max(0,n-pen/d),start:round+1,until:round+d})}
if(e.shield)shield(f,e.shield);if(e.buff)addBuff(f,e.buff);if(e.cleanse)cleanse(f);if(e.immune){f.immune=round+e.immune-1;f.immuneReceived=round}
if(e.guard){f.guard=e.guard;f.guardType=e.guardType;f.guardUntil=round+e.dur-1;f.guardReceived=round;f.guardNext=!!e.next;f.reflect=e.reflect||0}
if(e.counter){f.counter=e.counter;f.counterUntil=round+e.dur-1;f.counterReceived=round}
if(hit&&t.hp){if(e.debuff)addBuff(t,e.debuff,true);if(e.debuff2)addBuff(t,e.debuff2,true);if(e.poison)t.dots.push({n:e.poison[0],start:round+1,until:round+e.poison[1]});if(e.healDown){t.healDown=e.healDown[0];t.healDownUntil=round+e.healDown[1]-1;t.healDownReceived=round}if(e.seal){t.sealUntil=round+e.seal-1;t.sealReceived=round}if(e.removeBuff){const k=t.buffs.findIndex(b=>b.value>0&&(b.key===P||b.key===Q));if(k>=0)t.buffs.splice(k,1);else if(t.guardUntil>=round){t.guard=0;t.reflect=0}}}
if(a.id==='class'&&f.job==='Ma chiến sĩ')addBuff(f,[Q,1,2]);if(a.id==='class'&&f.job==='Pháp sư'&&!f.once.has('cycle')){f.once.add('cycle');f.energy=Math.min(6,f.energy+1);log('Ma lực tuần hoàn · +1 NL (quy đổi thử)')}
if(a.id==='attack'){if(f.job==='Ma chùy sư'&&f.count%3===0&&hit)addBuff(t,[Q,1,1],true);if(f.job==='Võ sĩ'&&f.count%2===0)addBuff(f,[A,1,2]);if(f.job==='Đoạt mệnh giả'&&hit)heal(f,1);f.lastAttackRound=round}
}
function strike(f,t,a,c){const n=damage(f,t,a,c);if(n<=0){effects(f,t,a,false);return}const hit=harm(t,n);if(a.effect.drain)heal(f,Math.floor((hit.hp+hit.absorbed)*a.effect.drain));if(t.reflect&&t.guardUntil>=round&&a.effect.type===M&&f.hp>0)harm(f,roundDamage(n*t.reflect));if(t.guardNext){t.guard=0;t.guardNext=false}if(t.counter&&t.counterUntil>=round&&t.hp>0&&f.hp>0){const c=t.counter;t.counter=0;harm(f,damage(t,f,{id:'counter',effect:{type:A}},c))}effects(f,t,a,true)}


 function valid(f,a){return canUse(f,a)&&!(a.id!=='attack'&&a.id!=='recover'&&f.sealUntil>=round)}
 function outcome(){const a=fighters.some(f=>f.side===0&&f.hp>0),z=fighters.some(f=>f.side===1&&f.hp>0);return a&&z?null:a?0:z?1:-1}
 function options(f){return ['attack','recover','class',f.learned].filter(Boolean).filter(id=>canUse(f,action(f,id),6,new Set())).map(id=>{const a=action(f,id);return {id,name:a.name,cost:a.cost,effect:a.effect||{}}})}
 function record(actor,target,a){events.push({actor:actor?.id||null,target:target?.id||null,action:a||null,losses:losses.splice(0),log:logs.splice(0),round,fighters:fighters.map(f=>snapshot(f,round))})}
 function run(plans){
  const alive=fighters.filter(f=>f.hp>0);
  for(const f of alive){let list=plans[f.id];if(f.monster){list=[{id:f.monster==='abyssBoss'&&f.energy>=6&&!(f.sealUntil>=round)?'class':'attack'},{id:'attack'}];plans[f.id]=list}if(!Array.isArray(list)||list.length!==2||budget(f,list.map(a=>a.id))===null)throw Error('Hành động không hợp lệ')}
  for(let slot=0;slot<2&&outcome()===null;slot++){
   const entries=alive.map(f=>({f,p:plans[f.id][slot]})).filter(x=>x.f.hp>0);const used=new Set();
   entries.sort((x,y)=>stat(y.f,S)-stat(x.f,S)||((round+slot)%2?x.f.side-y.f.side:y.f.side-x.f.side)||x.f.id.localeCompare(y.f.id));
   for(const {f,p} of entries){if(!f.hp||used.has(f.id)||outcome()!==null)continue;const a=action(f,p.id);if(!valid(f,a))continue;
    let target;if(f.monster==='abyssBoss'&&a.id==='attack'){const living=fighters.filter(t=>t.side!==f.side&&t.hp>0);if(living.length)target=living[random(living.length)];}else target=fighters.find(t=>t.id===p.target&&t.side!==f.side&&t.hp>0)||fighters.find(t=>t.side!==f.side&&t.hp>0);if(!target)break;
    const rival=entries.find(e=>e.f===target&&!used.has(target.id)&&(e.p.target===f.id||!e.p.target));
    const z=rival&&action(target,rival.p.id);
    if(a.effect?.coef&&z?.effect?.coef&&stat(f,S)===stat(target,S)&&valid(target,z)&&f.monster!=='abyssBoss'&&target.monster!=='abyssBoss'){
     const ca=coefficient(f,target,a.effect),cb=coefficient(target,f,z.effect);pay(f,a);pay(target,z);used.add(f.id);used.add(target.id);log('Đối chiêu · '+a.name+' / '+z.name);
     if(ca>cb){strike(f,target,a,ca-cb);effects(target,f,z,false)}else if(cb>ca){strike(target,f,z,cb-ca);effects(f,target,a,false)}else{effects(f,target,a,false);effects(target,f,z,false)}record(f,target,{...a,clash:z});continue;
    }
    pay(f,a);used.add(f.id);log(f.name+' · '+a.name);if(f.monster==='abyssBoss'&&a.id==='class'){for(const t of fighters.filter(t=>t.side!==f.side&&t.hp>0))strike(f,t,a,coefficient(f,t,a.effect))}else if(a.effect?.coef)strike(f,target,a,coefficient(f,target,a.effect));else effects(f,target,a);record(f,target,a)
   }
  }
  b.winner=outcome();if(b.winner===null){round++;b.round=round;for(const f of fighters){if(!f.hp)continue;f.energy=Math.min(6,f.energy+1);f.used.clear();f.buffs=f.buffs.filter(x=>x.until>=round);if(f.shieldUntil<round)f.shield=0;if(f.guardUntil<round){f.guard=0;f.reflect=0;f.guardNext=false}if(f.counterUntil<round)f.counter=0;for(const h of f.hots)if(h.start<=round&&h.until>=round)heal(f,Math.max(1,Math.floor(f.total.HP*h.n/100)));for(const d of f.dots)if(d.start<=round&&d.until>=round&&f.hp)harm(f,roundDamage(d.n));f.hots=f.hots.filter(h=>h.until>round);f.dots=f.dots.filter(d=>d.until>round)}b.winner=outcome();record(null,null,null)}
  b.events=events;b.version++;return view(b);
 }
 return {run,options,validate:(f,list)=>Array.isArray(list)&&list.length===2&&budget(f,list.map(a=>a.id))!==null}
}
module.exports={starter,validateBuild,makeBattle,view,engine,armorIds,weaponIds,rollRules,rollBudget,learnedSkillIds:[...learned.keys()]};

return module.exports;})(CharacterSkillCatalog);