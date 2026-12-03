// Equipment refit to native Canvas joints. Original decorative assets are retained;
 // every gear transform is uniform and independently anchored. No stretch-to-fit.
const CANVAS_WEAPON_SCALE={sword:.94,greatsword:.91,hammer:.90,dagger:1,sabre:.94,club:.94,katana:.94,wand:.90,scythe:.88,pike:.90,spear:.90,staff:.90,bow:.90};
const canvasWeaponScale=id=>CANVAS_WEAPON_SCALE[id]??.94;
function fittedArmor(p,d,set){
 const r=canvasRigSpec(d.id),id=set.id,blank=()=>rasterLayer(()=>{});
 const transform=(src,oldAnchor,newAnchor,k,angle=0)=>rasterLayer(g=>{if(!src)return;g.save();g.translate(...newAnchor);g.rotate(angle);g.scale(k,k);g.translate(-oldAnchor[0],-oldAnchor[1]);g.drawImage(src,0,0);g.restore()});
 const chestScale={human:.90,elf:.87,dwarf:.96,orc:1.01,demon:.90,dragon:.94}[d.id]??.90;
 const chestOld=[160,153],chestNew=[160,157];
 // Builders sometimes reuse the source body for belt detail. Feed it in the inverse
 // chest coordinate frame. All other body parts are composed fresh after fitting.
 const baseParts={head:blank(),torso:transform(p.torso,chestNew,chestOld,1/chestScale),legs:blank(),upperL:blank(),upperR:blank(),foreL:blank(),foreR:blank(),handL:blank(),handR:blank()};
 const iron=buildIronParts(baseParts),raw=id==='iron'?iron:buildArmorSet(baseParts,iron,d,set);
 const out={};
 out.torso=transform(raw.torso,chestOld,chestNew,chestScale);
 const old={L:{S:[108,168],E:[94,213],H:[91,235]},R:{S:[210,168],E:[226,213],H:[228,233]}};
 const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
 for(const side of ['L','R']){
  const prev=old[side],next=r.arms[side];
  const uAngle=angle(next.S,next.E)-angle(prev.S,prev.E);
  const fAngle=angle(next.E,next.H)-angle(prev.E,prev.H);
  const uScale=Math.hypot(next.E[0]-next.S[0],next.E[1]-next.S[1])/Math.hypot(prev.E[0]-prev.S[0],prev.E[1]-prev.S[1]);
  out['upper'+side]=transform(raw['upper'+side],prev.S,next.S,uScale,uAngle);
  const fitted=transform(raw['fore'+side],prev.E,[next.E[0],next.E[1]+5],.98,fAngle);
  out['fore'+side]=rasterLayer(g=>{g.drawImage(p['fore'+side],0,0);g.drawImage(fitted,0,0)});
 }
 // Separate left and right boot geometry. Keep native trousers; relocate the original
 // toe and greave as an intact shape, never stretch it across the two legs.
 out.legs=rasterLayer(g=>{
  g.save();g.beginPath();g.rect(0,0,320,r.hips.L[1]+30*r.unit+2);g.clip();g.drawImage(p.legs,0,0);g.restore();
  for(const [side,lo,hi,x] of [['L',0,160,128],['R',160,320,194]]){
   g.save();g.translate(r.hips[side][0],r.ground+2);g.scale(.77,.77);g.translate(-x,-316);
   g.beginPath();g.rect(lo,248,hi-lo,74);g.clip();g.drawImage(raw.legs,0,0);g.restore()
  }
 });
 const open=id==='iron'||id==='leather'||id==='reed'||id==='ronin';
 if(id==='reed'){
  // Kabuto: retain crown, crescent and articulated side flaps, redraw the central
  // fabric mask below the new eyes (y≈115) so it cannot cover their expression.
  out.helmet=rasterLayer(g=>{
   g.save();g.beginPath();g.rect(0,0,320,97);g.rect(0,97,112,70);g.rect(208,97,112,70);g.clip();g.drawImage(raw.helmet,0,0);g.restore();
   const x=160,y=129;racePoly(g,[[x-43,y-3],[x-20,y+2],[x,y],[x+20,y+2],[x+43,y-3],[x+34,y+18],[x+17,y+29],[x,y+32],[x-17,y+29],[x-34,y+18]],'#90806d','#51453c',2.1);
   for(let i=0;i<3;i++)raceLine(g,[[x-32,y+5+i*6],[x,y+9+i*6],[x+32,y+5+i*6]],'#bcab91',1.1);
  });
 }else if(open){
  // Original iron/leather caps and kasa keep their shape; shift the cap to sit on
  // the narrower forehead. Kasa already spans the head without stretching.
  out.helmet=transform(raw.helmet,[160,68],[160,id==='ronin'?67:73],id==='ronin'?.94:1.02);
 }else{
  out.helmet=transform(raw.helmet,[160,90],[160,96],1.04);
 }
 out.cape=raw.cape?transform(raw.cape,[160,149],[160,156],.94):null;
 // Sword legacy art uses an explicit grip at 228,233; move the whole asset as one.
 out.sword=transform(iron.sword,[228,233],r.arms.R.H,canvasWeaponScale('sword'));
 return out;
}
// Project a paired grip into both reach circles while preserving spacing.
function fitPairedGrip(r,x,y,dx,dy){
 const R=r.arms.R.S,L=r.arms.L.S,k=r.unit,maximum=60*k-.08,minimum=4*k+.08;
 const disks=[[R[0],R[1]],[L[0]+dx,L[1]+dy]];
 for(let i=0;i<120;i++)for(const [cx,cy] of disks){let vx=x-cx,vy=y-cy;let dist=Math.hypot(vx,vy);if(dist<1e-7){vx=1;vy=0;dist=1}if(dist>maximum||dist<minimum){const f=(dist>maximum?maximum:minimum)/dist;x=cx+vx*f;y=cy+vy*f}}
 return {right:[x,y],left:[x-dx,y-dy]};
}
