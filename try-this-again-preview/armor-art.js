'use strict';

const ArmorArt = (() => {
  const ink='#35231e';
  const line=ArtPaint.line;
  const layer=paint=>ArtPaint.layer(320,332,paint);
  const bootShapes={
    stitch:'M108 267l24 1 15-7 4 15-7 17 9 10-10 12-38 4-24-9 2-13 10-8 10-3Z',
    bolt:'M103 262l24 5 22-3-1 20-4 10 10 10-9 13-38 4-24-9-3-10 13-14 11-4Z',
    ridged:'M106 264l23-5 20 4-2 20 6 13 2 12-15 11-32 1-24-5-4-13 15-15 10-5Z',
    vents:'M103 261l24 5 25-2-3 25 9 11-7 16-14 7-34-2-26-11 5-15 15-10Z',
    diamond:'M108 265l17-8 22 5 2 20-7 11 8 11-12 12-36 4-18-7-5-9 12-15 13-6Z',
    scales:'M107 264l21-5 25 6-7 20-1 11 10 8-16 15-33 1-28-11 4-13 13-11 8-3Z',
    bands:'M109 262l24 2 18 7-4 23 8 13-15 13-38-2-24-5 4-14 13-12 9-1Z',
    lamella:'M106 269l22-6 19 2 4 17-4 14 6 12-13 11-35 2-21-9-4-12 13-13 11-5Z',
    wrap:'M107 271l20 1 22-7 1 19-5 9 8 12-8 10-37 3-24-7-4-12 12-10 12-6Z',
    sun:'M102 265l28-2 20 2-2 20-5 9 13 9-9 16-20 3-24-2-24-11 2-13 14-10Z'
  };
  const masks={
    ridged:{
      shell:'M116 88l24-5 25 13 24-12 19 5-4 38-24 24-17 10-32-13-15-22Z',
      slots:'M116 77l36 5-2 10-25-4-9-5Z M168 86l35-12-1 10-24 8Z',
      etch:'M145 107l15 13 15-13m-15 13 2 29'
    },
    vents:{
      shell:'M105 95l35-9 25 9 27-9 23 6-4 38-23 21-25 12-33-13-18-22Z',
      slots:'M111 82l34 0 19 6 22-6 30-2-3 9-25 5-23 8-26-7-26-5Z',
      etch:'M129 115l7 12m7-15 8 18m33-16-7 16m19-14-6 13'
    },
    diamond:{
      shell:'M111 90l30-6 24 13 24-14 18 8 1 31-24 22-19 17-30-17-24-26Z',
      slots:'M116 80l32 0 14 11-18 1-23-7Z M168 91l17-11 22-1-4 8-19 5Z',
      etch:'M165 100l10 17-12 19-11-18Z'
    },
    scales:{
      shell:'M104 96l23-13 35 14 24-8 26 3-8 32-24 32-21 8-21-15-16-18Z',
      slots:'M110 83l20-7 28 10-18 6-23-2Z M170 86l18-10 24 6-8 8-22 2Z',
      etch:'M132 111l11-4 8 9-8 9m21-20 9 11-10 11m27-18 5 8-9 8M145 132l15 11 14-10'
    },
    bands:{
      shell:'M109 87l25 7 28-7 28 5 22-7-3 28-19 33-28 16-28-14-20-19Z',
      slots:'M113 79l17-5 22 6-4 8-20-4Z M169 80l26-7 17 3-5 8-19-1-16 6Z',
      etch:'M122 109q38 14 79 0m-76 10q40 14 70 2m-66 10q35 14 58 3'
    },
    lamella:{
      shell:'M104 100l34-5 29 10 23-11 23 3-9 32-21 18-20 15-27-7-27-23Z',
      slots:'M108 82l27 0 23 12-15 4-30-9Z M171 93l20-13 26-2-5 8-27 13Z',
      etch:'M117 119q42 16 82 1m-70 13q31 9 63-3m-49 13 23 7 20-11'
    },
    sun:{
      shell:'M111 90l29-3 20 9 30-10 20 7-3 35-23 21-24 14-25-12-18-21Z',
      slots:'M114 83l30-8 13 10-10 7-25-4Z M167 88l11-12 31 5-7 7-24 6Z',
      etch:'M141 109l11 19m5-21 4 32m6-33-1 34m8-32-7 32m20-32-11 22'
    }
  };
  const setArt={
    leather:{
      plate:['#bd9367','#8c5f40','#55382e'], cloth:['#a79a75','#7a7352','#4e4b38'],
      edge:'#ebc595',detail:'stitch',closed:false,
      crown:'M96 96l-2-28q4-35 36-49 20-9 46-4 48 5 49 75l-16 18-6-31q-15-22-44-19-25-4-40 18l-11 31Z',
      brow:'M113 76q10-17 35-18l39 4 14 14-4 9q-38-14-71 4Z',
      chest:'M112 166l18-13 27 9 30-8 20 15-1 30-10 20 10 26-22 8-23-10-32 10-20-9 4-25-3-24Z',
      shoulder:'M11 155l17 9-2 21-12 15-24 9-19-11 5-15 11-17Z',
      cuff:'M-16 212l22-5 11 12-8 14-25-4-5-9Z'
    },
    iron:{
      plate:['#bab9a4','#808783','#50585a'], cloth:['#968a73','#6b6052','#483d34'],
      edge:'#e3d9b2',detail:'bolt',closed:false,
      crown:'M97 72l8-26 19-19 26-11 29 3 22 16 15 25 5 28-11 11-8-25-85 4-7 20-13-9Z',
      brow:'M102 70l30-9 55 1 25 8-1 14-20-8-21 2-5 30-12 2-5-30-26 2-17 8Z',
      chest:'M115 160l29 4 16 9 22-15 24-2 10 22-6 32-15 14 4 23-37 9-47-11 6-21-12-19Z',
      shoulder:'M14 153l16 14-1 19-13 17-27 12-19-14 2-20 15-17Z',
      cuff:'M-19 209l21-7 17 10 2 12-12 12-24-6-8-9Z'
    },
    steel:{
      plate:['#c9c6b3','#8b9897','#54666d'], cloth:['#a48264','#795842','#493b34'],
      edge:'#ecddbc',detail:'ridged',closed:true,
      crown:'M106 50l20-20 32-9 25 5 27 17 11 23-3 59-16 21-35 20-35-10-24-27-9-44Z',
      brow:'M103 73l22-19 27-2 12 10 17-11 30 13 6 22-26 13-56 1-27-12Z',
      chest:'M113 166l17-12 24 4 18 18 13-19 22-4 10 24-8 30-23 16-7 27-37 4-19-24-17-20-1-29Z',
      shoulder:'M11 149l16 4 10 14-7 19-22 14-6 17-30-12-4-20 13-23Z',
      cuff:'M-17 207l15-6 17 6 8 12-12 15-24 1-8-13Z'
    },
    darksteel:{
      plate:['#9a9293','#5e5756','#383139'], cloth:['#a0776a','#78514d','#482f34'],
      edge:'#cfaa90',detail:'vents',closed:true,
      crown:'M99 61l17-20 5-18 51-6 27 9 19 31 7 46-13 39-28 16-36 10-35-18-18-40Z',
      brow:'M99 76l34-16 28 10 54-10 8 14-12 21-50 13-51-12Z',
      chest:'M107 165l27-17 21 16 26-9 31 3 6 24-5 25-9 26-23 21-28-7-24 2-19-17-8-37Z',
      shoulder:'M13 149l23 8 8 17-12 23-25 7-11 16-23-14-7-25 21-21Z',
      cuff:'M-22 205l31-6 15 14-3 17-21 10-17-8-7-13Z'
    },
    mithril:{
      plate:['#c2d7c7','#7c9f99','#496b6a'], cloth:['#8e8fa3','#656b86','#434459'],
      edge:'#e9edc6',detail:'diamond',closed:true,
      crown:'M97 66l18-16 15-22 31-9 29 12 25 39 7 41-22 37-33 18-37-17-25-23Z',
      brow:'M98 71l20-17 36 6 12-14 16 15 27-5 16 16-8 18-20 7-29 14-34-13-20-3Z',
      chest:'M106 171l20-19 34 14 30-14 20 11 8 24-15 36-13 23-27 14-24-12-11-22-18-23Z',
      shoulder:'M12 152l22 12-7 16-14 17-17 6-14 12-13-10-3-20 18-23Z',
      cuff:'M-19 214l19-13 16 5 7 15-11 10-12 5-20-9Z'
    },
    dragon:{
      plate:['#b7a781','#887150','#524839'], cloth:['#a88a75','#7c6452','#4f4538'],
      edge:'#e2c48d',detail:'scales',closed:true,
      crown:'M106 63l15-15 4-22 15 16 23-21 16 15 26-12-2 28 18 15 3 42-16 27-20 17-31 7-29-12-20-23-13-24Z',
      brow:'M101 77l23-14 24 7 13-10 13 11 25-9 21 11-9 21-23 11-35 4-28-10Z',
      chest:'M102 173l24-23 28 15 35-15 20 12 12 21-13 31-14 12-4 22-32 15-24-11-5-19-20-22Z',
      shoulder:'M12 148l24 9 7 23-23 18-21 7-19 8-13-13-2-18 17-22Z',
      cuff:'M-23 207l20-11 20 6 9 15-14 19-26 3-9-12Z'
    },
    ancientaxe:{
      plate:['#ca9267','#9a6244','#613c37'], cloth:['#a6956b','#766047','#513e35'],
      edge:'#f0bf92',detail:'bands',closed:true,
      crown:'M103 54l-6-12 17-18 22 3 20-12 35 10 23 13 11 23-7 18 5 47-24 26-36 12-36-11-25-30Z',
      brow:'M99 62l33-12 29 6 28-9 27 12 9 19-16 19-28-1-15 12-28-12-24 3-14-13Z',
      chest:'M108 172l19-21 22 8 13 7 27-11 22 8 7 27-14 27-7 25-38 17-40-14-1-26-13-25Z',
      shoulder:'M14 152l21 6 4 15-11 24-24 12-27-5-10-15 5-20 22-11Z',
      cuff:'M-20 205l25-4 19 13-2 16-22 9-22-10Z'
    },
    reed:{
      plate:['#999f8d','#646f68','#424947'], cloth:['#bb7961','#8e5848','#563a36'],
      edge:'#dfb989',detail:'lamella',closed:true,
      crown:'M97 76l12-26 19-9 4-19 19 9 36-9 9 18 29 26-3 23-7 14 11 29-21 16-25-5-13 23-37-12-16-15-19-3Z',
      brow:'M93 78l33-10 31-12 26 8 34 5 13 13-12 13-24-1-29 9-28-7-34 12Z',
      chest:'M109 176l11-20 39 10 39-12 14 14 5 38-18 29-26 17-43 1-20-23-6-34Z',
      shoulder:'M11 150l18 12 9 21-16 20-25 9-26-9-7-21 18-22Z',
      cuff:'M-19 207l22-9 19 14-1 19-19 6-22-9Z'
    },
    ronin:{
      plate:['#c0ae87','#8f7c5d','#5f5249'], cloth:['#a1947b','#726852','#463e35'],
      edge:'#ead1a5',detail:'wrap',closed:false,
      crown:'M88 96Q90 62 116 48l15-22 27 6 27-4 20 14 16 25-7 31-18-17-16-17-48 2-16 14-10 23Z',
      brow:'M91 90l21-23 35-13 23 2 35 15 18 18-14 8-30-21-42-1-34 28Z',
      chest:'M105 164l25-12 33 12 30-13 21 15 1 22-10 32 14 28-21 12-27-15-26 15-31-9-6-21 3-24-7-25Z',
      shoulder:'M14 153l15 12-2 19-15 17-19 14-21-11-3-21 19-21Z',
      cuff:'M-19 212l17-12 19 10 4 15-12 10-29-4Z'
    },
    redlion:{
      plate:['#dec28d','#b28a54','#76513a'], cloth:['#bf795a','#954d3f','#5e392e'],
      edge:'#f2d6a0',detail:'sun',closed:true,
      crown:'M99 61l20-22 6-19 20 14 14-17 17 13 23-9 13 26 14 17-2 41-20 36-34 23-34-12-27-21-9-31Z',
      brow:'M101 73l23-18 23 9 18-12 17 9 25-9 16 22-7 15-30 12-13 2-27-1-35-12Z',
      chest:'M106 166l20-14 23 8 18 12 17-16 24 3 10 22-9 37-14 11-12 26-24 5-38-16-4-24-12-16Z',
      shoulder:'M12 149l20 6 14 21-12 17-24 10-14 15-24-11-6-23 19-25Z',
      cuff:'M-21 207l23-10 20 9 4 15-10 13-24 5-12-10Z'
    }
  };

  function put(g,d,b,c,w=3.2,metal=false) {
    ArtPaint.silhouette(g,d,b,c,ink,w,metal?'metal':'matte');
  }
  function plate(g,d,b,s,width) {
    put(g,d,b,s.plate,width,!['stitch','wrap'].includes(s.detail));
  }
  function local(g,x,y,draw,mirror=false) {
    g.save();
    g.translate(x,y);
    if(mirror)g.scale(-1,1);
    draw();
    g.restore();
  }
  function round(g,x,y,r,s) {
    g.fillStyle=ink;
    g.beginPath();
    g.arc(x,y,r,0,Math.PI*2);
    g.fill();
    g.fillStyle=s.edge;
    g.beginPath();
    g.arc(x-.55,y-.7,r*.49,0,Math.PI*2);
    g.fill();
  }
  function ornament(g,s,x,y,scale=1) {
    g.save();g.translate(x,y);g.scale(scale,scale);
    const pale=s.edge;
    if(s.detail==='stitch'||s.detail==='wrap'){
      line(g,'M-13-6q13 6 26 0m-25 12q13 5 24-1',ink,2.3);
      for(let i=-11;i<=11;i+=5)line(g,`M${i}-5l2 11`,pale,1.4);
    }else if(s.detail==='diamond'||s.detail==='scales'){
      for(const [a,b] of [[0,-7],[-9,4],[9,4]]){
        put(g,`M${a} ${b-6}l6 6-6 7-6-7Z`,[a-7,b-7,a+7,b+8],s.cloth,1.5);
        line(g,`M${a-3} ${b}l3-3`,pale,1.3);
      }
    }else if(s.detail==='sun'){
      round(g,0,0,5,s);
      for(let i=0;i<8;i++){
        g.save();g.rotate(i*Math.PI/4);
        line(g,'M0-8l0-5m0 4 2-2',pale,1.9);
        g.restore();
      }
    }else if(s.detail==='lamella'||s.detail==='bands'){
      for(const y of [-7,1,9]){
        line(g,`M-14 ${y}q14 5 28 0`,pale,1.65);
        line(g,`M-8 ${y}l1 4m15-4-1 4`,ink,1.4);
      }
    }else{
      line(g,'M-15-6l6 9 9 4 9-4 6-9M-10-7l10 6 10-6',pale,1.85);
      round(g,0,6,2.6,s);
    }
    g.restore();
  }

  function helmet(g,s) {
    plate(g,s.crown,[87,11,232,170],s,4.2);
    const mask=masks[s.detail];
    if(s.closed){
      plate(g,mask.shell,[100,81,220,165],s,3);
      line(g,mask.etch,s.detail==='vents'?ink:s.edge,2.05);
    }
    plate(g,s.brow,[90,43,232,114],s,3.6);
    if(s.closed){
      put(g,mask.slots,[105,72,220,104],['#33241f'],1.1);
      if(s.detail==='sun')ornament(g,s,162,113,.56);
    }else{
      line(g,'M106 66q34-17 88-14',s.edge,2.1);
    }
    ornament(g,s,159,41,.65);
  }

  function chest(g,s) {
    plate(g,s.chest,[100,146,224,265],s,4.4);
    put(g,'M114 210q26 13 49 11 21-1 44-12l-4 13-23 14-25 1-28-6-15-12Z',[109,207,210,240],s.cloth,2.4);
    line(g,'M119 174l14-10 27 12 28-13 12 1m-77 30 10 13m62-16-9 14',s.edge,2.3);
    ornament(g,s,161,195,1.25);
    put(g,'M145 217l14-1 14 6-4 13-20 3-6-9Z',[140,214,176,241],['#bc9364','#79543e','#4b352b'],2.6);
    line(g,'M151 226l7-5 8 7-8 5Z',s.edge,1.7);
    round(g,125,220,2.3,s);round(g,196,218,2.3,s);
    line(g,'M118 237l20 9 19-5m20 3 11 4 10-10',s.edge,1.45);
  }

  function upper(g,s,right) {
    local(g,right?226:94,0,()=>{
      plate(g,s.shoulder,[-38,146,48,223],s,3.85);
      plate(g,'M-26 185q20 10 43 0l12-10-1 13-14 17-20 10-20-12Z',[-30,171,32,218],s,2.5);
      line(g,'M-24 178q10-13 26-17l16 3',s.edge,1.65);
      ornament(g,s,-3,184,.54);
      round(g,-18,198,2.15,s);
    },right);
  }

  function fore(g,s,right,base) {
    g.drawImage(base,0,0);
    local(g,right?226:94,0,()=>{
      plate(g,s.cuff,[-27,193,29,243],s,3.2);
      line(g,'M-16 217l15-7 15 4m-28 9 13 3 16-3',s.edge,1.7);
      round(g,-10,223,2.3,s);
    },right);
  }

  function legs(g,s,base) {
    g.save();
    g.beginPath();
    g.rect(0,0,320,278);
    g.clip();
    g.drawImage(base,0,0);
    g.restore();
    for(const right of [false,true]){
      local(g,right?320:0,0,()=>{
        plate(g,bootShapes[s.detail],[75,255,160,325],s,4.05);
        plate(g,'M89 299l14-9 35-3 11 11-5 10-36 7-22-8Z',[83,284,152,318],s,2.55);
        line(g,'M108 273l17 2 17-5m-52 33 16 6 31-5',s.edge,1.85);
        ornament(g,s,122,291,.49);
      },right);
    }
  }

  function cape(g,s) {
    put(g,'M113 155q42-14 86 1l18 53 28 72-18-3-13 13-18-11-19 16-13-12-23 8-9-13-18 7-23-15 9-61Z',[88,143,248,297],s.cloth,4.3);
    line(g,'M128 165q2 50-19 106m39-108q3 63-6 113m38-114q17 68 20 119m-96-17 15 7 13-3m43 12 20-15 12 8 14-5',s.edge,1.7);
  }

  function build(id,body) {
    const s=setArt[id];
    return {
      helmet:layer(g=>helmet(g,s)),
      torso:layer(g=>chest(g,s)),
      upperL:layer(g=>upper(g,s,false)),
      upperR:layer(g=>upper(g,s,true)),
      foreL:layer(g=>fore(g,s,false,body.foreL)),
      foreR:layer(g=>fore(g,s,true,body.foreR)),
      legs:layer(g=>legs(g,s,body.legs)),
      cape:['steel','darksteel','mithril','dragon','redlion'].includes(id)?layer(g=>cape(g,s)):null,
      closed:s.closed
    };
  }

  return {build};
})();
