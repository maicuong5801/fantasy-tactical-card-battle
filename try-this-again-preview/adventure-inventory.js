// Local prototype inventory. Idempotent reward receipts. Not an account/cloud save.
const AdventureInventory=(()=>{
 const key='tta.adventure.inventory.v1';
 const initial=()=>({gold:0,ore:0,items:{},claimed:[]});
 function read(){try{const v=JSON.parse(localStorage.getItem(key));if(v&&v.items&&Array.isArray(v.claimed))return v}catch{}return initial()}
 function write(v){const json=JSON.stringify(v);if(localStorage.getItem(key)!==json){localStorage.setItem(key,json);window.TTAAccount?.updateInventory(v)}return v}
 function collect(rewards){const v=read();for(const r of rewards||[]){if(!r.id||v.claimed.includes(r.id))continue;v.claimed.push(r.id);v.gold+=r.gold||0;v.ore+=r.ore||0;for(const i of r.items||[]){const k=i.slot+':'+i.item;v.items[k]=(v.items[k]||0)+(i.count||1)}}return write(v)}
 function adopt(build){const v=read();if(build)for(const slot of ['helmet','armor','boots','sword'])if(build.equipped?.[slot]){const id=slot==='sword'?build.weapon:build.armor?.[slot];if(id)v.items[slot+':'+id]=Math.max(1,v.items[slot+':'+id]||0)}return write(v)}
 function owns(slot,id){return (read().items[slot+':'+id]||0)>0}
 return {read,collect,adopt,owns};
})();
function drawMysteriousOre(g,x,y,k=1,now=0){g.save();g.translate(x,y);g.scale(k,k);const glow=g.createRadialGradient(0,0,3,0,0,45);glow.addColorStop(0,'#8bf9ad80');glow.addColorStop(1,'#6df4a000');g.fillStyle=glow;g.fillRect(-46,-46,92,92);
 function gem(pts,fill,stroke='#285742'){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke()}
 gem([[-34,20],[-38,-8],[-22,-27],[-5,-19],[4,9],[-13,27]],'#438b6d');gem([[-38,-8],[-22,-27],[-20,7],[-34,20]],'#86dcb0');gem([[-22,-27],[-5,-19],[4,9],[-20,7]],'#236a51');gem([[-5,19],[-9,-12],[10,-35],[28,-24],[37,1],[23,28]],'#56a982');gem([[-9,-12],[10,-35],[15,-5],[-5,19]],'#adf4c4');gem([[10,-35],[28,-24],[37,1],[15,-5]],'#367a60');gem([[15,-5],[37,1],[23,28],[-5,19]],'#31805b');g.strokeStyle='#c7ffce';g.lineWidth=1.2;for(let j=0;j<5;j++){const a=now*.001+j*1.26;g.beginPath();g.moveTo(Math.cos(a)*31,Math.sin(a)*31);g.lineTo(Math.cos(a)*39,Math.sin(a)*39);g.stroke()}g.restore()}
function drawTreasureChest(g,x,y,t=0){const q=Math.max(0,Math.min(1,t)),ease=q*q*(3-2*q);g.save();g.translate(x,y);g.clearRect(-180,-150,360,250);
 const shape=(p,c,ink='#3f3024',w=3)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=c;g.fill();g.strokeStyle=ink;g.lineWidth=w;g.lineJoin='round';g.stroke()};
 if(q>0){const r=g.createRadialGradient(0,-23,0,0,-23,112);r.addColorStop(0,'#fff3a8dc');r.addColorStop(.45,'#f8c76055');r.addColorStop(1,'#efae4400');g.fillStyle=r;g.fillRect(-145,-145,290,180);g.globalAlpha=.72*ease;for(let i=0;i<9;i++){const a=-Math.PI+i*Math.PI/8;shape([[0,-22],[Math.cos(a-.05)*113,-22+Math.sin(a-.05)*113],[Math.cos(a+.05)*113,-22+Math.sin(a+.05)*113]],'#ffe7a0','#ffe7a000',0)}g.globalAlpha=1}
 g.fillStyle='#15120e66';g.beginPath();g.ellipse(0,46,83,13,0,0,Math.PI*2);g.fill();
 shape([[-70,-27],[-55,-42],[65,-42],[76,-27],[76,35],[64,46],[-66,46],[-76,35]],'#795334');shape([[-67,-25],[67,-25],[67,36],[-67,36]],'#9c7044');for(const yy of [-9,9,27]){g.strokeStyle='#68472e';g.lineWidth=2;g.beginPath();g.moveTo(-65,yy);g.lineTo(66,yy);g.stroke()}
 for(const xx of [-52,44])shape([[xx,-27],[xx+12,-27],[xx+12,45],[xx,45]],'#bca373','#5d4c34',2);
 // Lid rotates upward from the back hinge.
 const top=-27-63*ease,edge=-27-42*ease;shape([[-76,-27],[-70,top-14],[67,top-14],[76,-27],[65,edge],[-65,edge]],'#a57c4b');shape([[-70,top-14],[67,top-14],[62,top-25],[-58,top-25]],'#c1985e');
 for(const xx of [-52,44])shape([[xx,-27],[xx,top-15],[xx+12,top-15],[xx+12,-27]],'#c5ac79','#5d4c34',2);
 shape([[-12,-31],[12,-31],[12,-7],[-12,-7]],'#d6bb7f','#625036',2);g.fillStyle='#453929';g.beginPath();g.arc(0,-18,3,0,Math.PI*2);g.fill();g.restore()}
