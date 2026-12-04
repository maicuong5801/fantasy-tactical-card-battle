// Combat 007: presentation-only skill choreography; authoritative effects remain in combat.html.
const SkillAnimation=(()=>{
const table={
'Thánh Kiếm Hộ Mệnh':['ward','#f4d995','halo', 'heal','shield'],
'Liên Trảm':['combo','#f1debe','double'],
'Ma Kiếm Xâm Thực':['slash','#ae82e9','curse','magic','down'],
'Thánh Vực':['cast','#f5dc9a','sanctuary','heal','up'],
'Phá Sơn':['crush','#e6ba83','fracture'],
'Ma Kiếm Chấn Địa':['crush','#a98be0','quake','magic','down'],
'Bất Động Thành':['guard','#b7c4ca','bastion','shield'],
'Ma Pháp Phản Chấn':['guard','#95c7ff','mirror','shield'],
'Phúc Âm':['cast','#f5d9a1','hymn','heal','up'],
'Huyết Nộ':['crush','#df6555','rage'],
'Chấn Hồn':['crush','#ba8ee8','soul','magic','down'],
'Giải Độc':['cast','#9cdeb2','cleanse','heal','clean'],
'Đoạt Mệnh':['dash','#e4b7a5','execute'],
'Ảnh Độc':['dash','#9aaf67','venom','magic','down'],
'Hộ Mệnh':['ward','#a7e0b4','leafward','heal','shield'],
'Hoành Trảm':['sweep','#efcf9f','horizontal'],
'Huyết Nguyệt':['sweep','#d96e86','crescent','magic','down'],
'Tịnh Tâm':['cast','#b9dfef','lotus','heal','clean'],
'Tam Liên Kích':['combo','#ebc49a','triple'],
'Trì Trệ Chú':['spell','#b5a0da','chains','magic','down'],
'Sinh Mệnh Chi Kiếm':['cast','#a4e3ad','lifeBlade','heal','up'],
'Nhất Thiểm':['dash','#e3e8ef','flash'],
'Quỷ Nguyệt Trảm':['sweep','#b94e7c','bloodMoon','magic','self'],
'Đại Trị Liệu':['cast','#d7f1b1','greatHeal','heal'],
'Ma Lực Cường Hóa':['crush','#eda965','imbue','up'],
'Ma Lực Bộc Phát':['spell','#9dcbff','burst','magic'],
'Chuyển Giao Sinh Mệnh':['cast','#92d9c3','transfer','heal','self'],
'Huyết Liêm':['sweep','#dc6575','drain','heal'],
'Ấn Tử Vong':['spell','#aa80bd','deathMark','magic','down'],
'Thánh Quang':['cast','#fff0b8','sun','heal','up'],
'Quán Xuyên':['thrust','#f1dbac','pierce'],
'Lôi Thương':['thrust','#8cceff','lightning','magic','down'],
'Hộ Vệ Thánh Ấn':['ward','#f5d29b','holySeal','heal','shield'],
'Nghênh Kích':['guard','#d7d6c0','counter','shield'],
'Phong Ấn':['spell','#c3a0f0','seal','magic','down'],
'Điều Hòa Sinh Khí':['cast','#a4d9b1','breath','heal'],
'Phá Thế':['thrust','#f1c58c','shatter'],
'Linh Vực':['spell','#91cbd4','spirit','magic','down'],
'Sinh Mệnh Chi Tiễn':['cast','#9fddb0','lifeArrow','heal'],
'Xuyên Tâm Tiễn':['bow','#f4dfb2','pierce'],
'Tinh Vũ':['bow','#a8c7ff','starRain','magic'],
'Trị Liệu':['cast','#a5dca0','heal','heal'],
'Tái Sinh':['cast','#9adfbf','renew','heal'],
'Thanh Tẩy':['cast','#d1edf0','purify','heal','clean'],
'Cứu Rỗi':['cast','#f1e5a2','salvation','heal'],
'Lá Chắn Sinh Mệnh':['ward','#a9e0b4','lifeShield','shield'],
'Gia Tốc':['cast','#a1e0ee','speed','up'],
'Suy Nhược':['spell','#c5a387','weak','down'],
'Ma Suy':['spell','#ab91d6','manaDown','down','magic'],
'Phá Thủ':['spell','#dcb18a','break','down'],
'Trì Trệ':['spell','#abb8d9','slow','down'],
'Cường Kích (thử)':['crush','#efcb91','power'],
'Phá giáp phép (thử)':['spell','#93b9ef','magicBreak','magic'],
'Ma Khiên (thử)':['ward','#9cbbef','magicShield','shield'],
'Chiến Ý (thử)':['cast','#e8a978','will','up']
};
function plan(a,profile='slash'){
const e=a.effect||{},offensive=!!e.coef,normal=a.id==='attack',recover=a.id==='recover';
const recipe=table[a.name]||[recover?'recover':normal?(profile==='bow'?'bow':profile==='magic'?'spell':profile==='thrust'?'thrust':profile==='scythe'?'sweep':'slash'):'cast','#f1debe',normal?'normal':'generic'];
let [style,color,motif,...flags]=recipe;
if(offensive&&profile==='bow')style='bow';else if(offensive&&profile==='thrust'&&style!=='spell')style='thrust';
const hits=offensive?Math.max(1,e.hits||1):0,melee=offensive&&!['bow','spell'].includes(style),ranged=offensive&&!melee;
const windup=recover?0:normal?160:style==='dash'?120:style==='crush'?320:melee?260:380;
const interval=normal?410:style==='dash'?300:style==='combo'?380:style==='bow'?440:500;
const contacts=Array.from({length:hits},(_,j)=>windup+interval*(j+1));
const apply=contacts.at(-1)??(recover?220:1400);
const duration=recover?320:normal?1000:hits?Math.max(1500,apply+620):1800;
return {skillName:a.name,style,color,motif,flags,hits,melee,ranged,windup,interval,contacts,apply,duration,profile,offensive,normal,recover,heal:!!(e.heal||e.hot||e.drain),shield:!!(e.shield||e.guard||e.counter),up:!!e.buff,down:!!(e.debuff||e.debuff2||e.poison||e.healDown||e.seal||e.removeBuff),clean:!!(e.cleanse||e.immune),self:!!(e.self||e.selfPct),magic:e.type==='S.ATK'};
}
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function pose(m,t){
 if(m.recover)return {kind:'recover',lift:Math.sin(Math.PI*clamp(t/m.duration))*.2};
 if(m.hits){
 const first=m.contacts[0],last=m.contacts.at(-1),start=first-m.interval*.8;
 let j=0;while(j<m.hits-1&&t>m.contacts[j]+m.interval*.2)j++;
 const c=m.contacts[j],a=j===0?0:m.contacts[j-1]+m.interval*.2,b=j===m.hits-1?m.duration:c+m.interval*.2;
 // Explicit full windup, strike and recoil for every hit, including repeated shots.
 let phase=t<c?(t<a?0:570*clamp((t-a)/(c-a))):570+430*clamp((t-c)/(b-c));
 if(m.style==='bow'){const release=Math.max(a+1,c-160);phase=t<release?540*clamp((t-a)/(release-a)):t<c?540+150*clamp((t-release)/(c-release)):690+310*clamp((t-c)/(b-c))}
 return {kind:'strike',style:m.style,motif:m.motif,phase,index:j,alternate:j%2===1,contact:c,progress:clamp(t/m.duration)};
 }
 return {kind:'cast',style:m.style,motif:m.motif,lift:t<400?smooth(t/400):t<1400?1:1-smooth((t-1400)/400)};
}
return {table,plan,pose};
})();
