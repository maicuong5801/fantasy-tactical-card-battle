// Idle breathing in the parent canvas: the iframe's CSS animation is not captured by drawImage.
// Origin is the existing foot anchor, so breathing does not move the platform or detach equipment.
const BattleIdle=(()=>{
 function pose(now,phase=0){const a=now*Math.PI*2/2300+phase,b=Math.sin(a);return {sx:1-.009*b,sy:1+.026*b,sway:.009*Math.sin(a*.5)}}
 function draw(g,src,now,phase=0,active=false){g.save();if(!active){const p=pose(now,phase);g.transform(p.sx,0,p.sway,p.sy,0,0)}g.drawImage(src,-340,-434);g.restore()}
 return {pose,draw};
})();