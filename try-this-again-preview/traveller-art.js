'use strict';

const TravellerArt = (() => {
  const ink = '#2c201c';
  const races = {
    human: { skin: ['#d5a678', '#b78359', '#875a43'], hair: ['#664432', '#332722'], cloth: ['#8e9280', '#536556', '#354b40'], thread: '#aea88b' },
    elf: { skin: ['#e5c5a3', '#c49c7c', '#9b725c'], hair: ['#d4bf98', '#786247'], cloth: ['#a1a285', '#65765d', '#3f5340'], thread: '#c9bb8d' },
    dwarf: { skin: ['#d5a174', '#b67550', '#87503e'], hair: ['#af7751', '#673e2c'], cloth: ['#a47762', '#805541', '#534039'], thread: '#cb9e78' },
    orc: { skin: ['#a4a975', '#7b8759', '#546347'], hair: ['#5e5541', '#312e27'], cloth: ['#a49869', '#736c4e', '#4b4937'], thread: '#c1b78c' },
    demon: { skin: ['#aa8790', '#856175', '#60465c'], hair: ['#675061', '#352a35'], cloth: ['#9a8382', '#725961', '#4d3e4b'], thread: '#c4a2a0' },
    dragon: { skin: ['#dfb684', '#c3916c', '#9d7357'], hair: ['#c7ae82', '#816a4c'], cloth: ['#929b8f', '#637770', '#3b5756'], thread: '#b0bba3' }
  };
  const leather = ['#ac8058', '#785239', '#50372c'];
  const linen = ['#c7ae83', '#9b805a', '#6e604c'];
  const horn = ['#dfc79f', '#a18966', '#685744'];
  // All plates use the established 320×332 body space. Mount points live in the rig.
  function layer(paint) {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 332;
    paint(canvas.getContext('2d'));
    return canvas;
  }

  function fill(g, points, colors, width = 3.6) {
    ArtPaint.polygon(g, points, colors, ink, width);
  }

  function line(g, points, color, width = 1.65) {
    g.save();
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    ArtPaint.outline(g, color, width);
    g.restore();
  }

  function dot(g, x, y, radius, color) {
    g.beginPath();
    g.arc(x, y, radius, 0, 2 * Math.PI);
    g.fillStyle = color;
    g.fill();
  }

  function stitch(g, x, y, count, dx, dy, color) {
    for (let i = 0; i < count; i++) {
      line(g, [[x - 1.5, y + 2], [x + 1.5, y - 1]], color, 1.35);
      x += dx;
      y += dy;
    }
  }

  function feet(g) {
    fill(g, [[111,239],[152,241],[164,235],[202,239],[210,258],[216,281],[227,295],[226,310],[203,316],[178,313],[170,303],[170,285],[161,258],[151,262],[149,287],[152,302],[142,314],[104,318],[82,313],[78,304],[88,291],[103,277]], ['#a69275','#79674f','#51443a']);
    fill(g, [[104,278],[125,279],[149,273],[145,290],[151,302],[141,313],[106,317],[82,312],[79,304],[89,291]], leather);
    fill(g, [[169,276],[191,280],[211,276],[216,289],[228,301],[227,310],[209,315],[179,312],[170,302]], leather);
    line(g,[[88,304],[111,310],[143,305]],'#3f2c25',2.6);
    line(g,[[180,303],[202,309],[221,304]],'#3f2c25',2.6);
    line(g,[[105,285],[126,286],[144,282]],'#c19b6a',1.8);
    line(g,[[176,284],[194,288],[213,284]],'#c19b6a',1.8);
    stitch(g,100,297,5,5,1,'#d6ad7b');
    stitch(g,185,298,5,6,.5,'#d6ad7b');
    line(g,[[134,251],[138,263],[129,274]],'#4a3e35',2);
    line(g,[[181,249],[187,265],[201,271]],'#534337',1.9);
  }

  function chest(g, palette) {
    fill(g, [[111,161],[128,154],[151,162],[178,158],[195,152],[208,159],[213,174],[212,197],[205,213],[212,235],[207,250],[188,252],[169,244],[154,249],[137,257],[110,251],[102,243],[108,222],[107,210],[112,190],[108,175]], palette.cloth);
    fill(g, [[134,151],[149,157],[169,156],[186,149],[185,161],[168,174],[149,171],[137,163]], linen, 2.5);
    fill(g, [[126,170],[138,173],[135,197],[120,214],[117,202],[122,184]], [palette.cloth[1],palette.cloth[2]], 1.6);
    line(g,[[147,175],[143,191],[153,205]],palette.thread,1.6);
    line(g,[[183,178],[179,195],[189,206]],'#30272180',2);
    line(g,[[113,238],[134,245],[154,238]],palette.thread,1.8);
    line(g,[[173,234],[186,242],[201,242]],'#2e2c2585',2.1);
    fill(g, [[108,213],[136,216],[166,214],[203,204],[209,216],[202,226],[171,229],[139,232],[107,226]], leather, 2.8);
    line(g,[[114,217],[142,220],[153,218]],'#b78a5f',1.55);
    line(g,[[168,219],[188,216],[201,212]],'#b78a5f',1.55);
    fill(g, [[145,214],[163,211],[167,225],[148,229]], ['#d2ab76','#92704a'], 2.2);
    fill(g, [[150,217],[159,216],[161,223],[152,224]], ['#5c4130','#44322a'], 1.05);
    fill(g, [[187,214],[203,212],[213,219],[211,239],[198,249],[184,242],[182,227]], leather, 2.65);
    line(g,[[187,223],[198,229],[209,221]],'#c99662',1.7);
    stitch(g,188,234,3,1,4,'#c49e72');
  }

  function limb(side, palette) {
    const right = side === 'R';
    // The existing pairs aren't mirrored: the leading wrist sits farther out.
    const points = right ? [[205,155],[219,157],[232,169],[240,188],[242,203],[235,214],[222,216],[211,208],[205,190],[200,172]] :
      [[104,155],[116,159],[123,174],[122,190],[116,207],[106,219],[90,220],[76,213],[70,199],[74,181],[85,168],[97,159]];
    return layer(g => {
      fill(g, points, palette.cloth);
      line(g, right ? [[210,162],[220,168],[230,178]] : [[81,181],[90,170],[103,163]], palette.thread, 1.8);
      line(g, right ? [[215,199],[223,207],[235,204]] : [[79,203],[92,212],[107,210]], '#2f2922bd', 2.9);
      line(g, right ? [[221,210],[231,211]] : [[87,213],[103,216]], palette.thread, 1.4);
      dot(g, right ? 223 : 92, 199, 2, '#ba9867');
    });
  }

  function forearm(side, palette) {
    const right = side === 'R';
    return layer(g => {
      const points = right ? [[218,205],[231,207],[238,214],[241,227],[236,236],[224,239],[215,231],[211,218]] :
        [[83,208],[102,208],[110,216],[109,230],[100,241],[85,242],[75,232],[75,219]];
      fill(g, points, palette.skin);
      fill(g, right ? [[215,211],[231,211],[238,217],[239,226],[224,230],[215,223]] :
        [[79,213],[99,212],[108,218],[105,228],[88,232],[77,225]], linen, 2.1);
      line(g, right ? [[217,216],[229,215],[236,219]] : [[81,216],[94,216],[104,220]], '#dac398', 1.45);
      line(g, right ? [[215,220],[231,222],[237,218]] : [[81,221],[97,225],[104,223]], '#7a6046', 1.3);
    });
  }

  function hand(side, palette) {
    const right = side === 'R';
    return layer(g => {
      fill(g, right ? [[219,222],[231,219],[239,224],[242,233],[237,241],[231,247],[221,248],[214,242],[213,232]] :
        [[80,223],[90,220],[101,222],[107,230],[108,241],[101,249],[91,252],[80,247],[73,240],[73,231]], palette.skin, 3.5);
      line(g, right ? [[219,229],[227,228],[232,232],[230,237],[225,241]] :
        [[78,233],[85,229],[93,232],[95,239],[101,241]], '#513b30', 2);
      line(g, right ? [[232,226],[236,231]] : [[82,228],[88,225],[95,227]], palette.skin[0], 1.65);
    });
  }

  function ears(g, palette, id) {
    const long = id === 'elf' || id === 'orc' || id === 'demon';
    const tip = id === 'elf' ? 54 : 76;
    for (const side of [1, -1]) {
      g.save();
      if (side < 0) { g.translate(320, 0); g.scale(-1, 1); }
      const points = long ? [[111,87],[94,77],[tip,63],[tip+10,92],[92,113],[112,118]] :
        [[111,88],[100,87],[93,98],[99,114],[112,119]];
      fill(g, points, palette.skin, 3.5);
      line(g, long ? [[tip+12,79],[92,98],[108,105]] : [[102,94],[101,104],[106,111]], palette.skin[2], 1.85);
      if (id === 'elf' || id === 'orc') {
        dot(g, 98, 110, 3.7, ink);
        dot(g, 98, 109, 2, '#c7a36e');
      }
      g.restore();
    }
  }

  function head(g, palette, id) {
    if (id === 'dragon' || id === 'demon') {
      for (const side of [1, -1]) {
        g.save();
        if (side < 0) { g.translate(320, 0); g.scale(-1, 1); }
        const tip = id === 'demon' ? 74 : 89;
        fill(g, [[124,54],[104,56],[90,46],[79,30],[tip,10],[92,22],[102,33],[116,36]], horn);
        line(g,[[85,24],[97,38],[106,43]],'#e7c79e',1.5);
        line(g,[[91,39],[100,35]],'#695643',1.65);
        line(g,[[98,47],[109,41]],'#695643',1.65);
        g.restore();
      }
    }
    ears(g,palette,id);
    const jaw = id === 'orc' ? 148 : 142;
    fill(g, [[132,141],[181,140],[185,153],[173,165],[143,165],[129,156]], palette.skin, 3.25);
    fill(g, [[112,55],[125,42],[149,35],[172,37],[193,47],[204,67],[203,98],[211,113],[203,128],[189,jaw],[174,155],[154,158],[134,152],[117,139],[107,122],[105,96],[107,74]], palette.skin, 4.5);
    fill(g, [[113,77],[123,69],[135,67],[127,85],[122,110],[113,117],[110,99]], [palette.skin[0],palette.skin[1]], 1.2);
    line(g,[[155,91],[152,109],[159,112],[168,108]],'#674734bf',1.9);
    line(g,[[174,124],[162,127],[149,125]],'#51372d',2.45);
    line(g,[[181,131],[192,125]],'#7a5747a9',1.5);
    faceHair(g,palette,id);

    for (const [x, y, rise] of [[134,89,-4],[179,89,3]]) {
      line(g, [[x-9,y+rise],[x-2,y-3],[x+7,y-2]], palette.hair[1], id==='orc'?3.7:3.0);
      dot(g,x,y+8,id==='demon'?4.1:3.8,ink);
      dot(g,x-1,y+7,1.2,id==='demon'?'#eab688':'#e6d8b0');
    }
    if(id==='human') line(g,[[189,92],[184,101],[186,104]],'#8a5d48',1.8);
    if(id==='demon') {
      line(g,[[121,102],[119,111],[123,120]],'#d4a19892',2);
      line(g,[[191,101],[195,111],[191,117]],'#d4a19892',2);
    }
    if(id==='dragon') {
      for(const side of [1,-1]){
        for(const [dx,y] of [[32,79],[39,88],[38,101],[29,111]]){
          const x=157+side*dx;
          fill(g,[[x-4,y],[x,y-4],[x+4,y],[x,y+4]],horn,1.2);
        }
      }
    }
  }

  function faceHair(g, palette, id) {
    const hair = palette.hair;
    const crop = id === 'orc' || id === 'demon';
    const fringe = id === 'elf' || id === 'dragon';
    const crest = fringe ?
      [[101,82],[99,55],[109,38],[127,29],[156,25],[184,30],[205,44],[216,64],[208,91],[197,84],[185,58],[170,68],[152,63],[129,70],[115,91]] :
      [[101,85],[98,61],[105,44],[116,36],[124,25],[136,30],[147,23],[157,28],[170,23],[189,32],[205,43],[213,62],[208,89],[195,85],[185,65],[170,61],[153,68],[134,64],[119,79],[113,91]];
    fill(g,crest,hair,4.1);
    line(g,[[111,57],[129,44],[149,39],[168,38]],fringe?'#e5ca9f':'#9f7457',1.9);
    line(g,[[114,63],[129,53],[146,47]],fringe?'#d6bf95':'#89684c',1.35);
    line(g,[[174,41],[192,51],[203,68]],fringe?'#e2c89e':'#8d6a53',1.55);
    if(crop) line(g,[[105,72],[111,62],[117,57]],'#806357',2);

    if(id==='dwarf'||id==='human'){
      const beard=id==='dwarf'?
        [[108,113],[123,124],[141,126],[151,119],[163,123],[177,120],[196,112],[203,123],[197,150],[182,179],[167,169],[153,181],[137,170],[119,152]] :
        [[109,119],[126,128],[141,131],[153,124],[167,126],[182,121],[199,117],[201,130],[188,147],[171,156],[149,158],[128,149],[115,137]];
      fill(g,beard,hair,3.6);
      line(g,[[137,132],[153,134],[173,133],[184,128]],'#d0a280bb',1.75);
      line(g,[[146,135],[161,137],[176,134]],'#392920',2.4);
      const ends=id==='dwarf'?[153,158,165,162,156]:[144,149,152,152,148];
      ends.forEach((y,i)=>line(g,[[124+i*15,137],[129+i*14,y-5],[131+i*14,y]],id==='dwarf'?'#ba875d':'#946b4a',1.35));
    }
    if(id==='orc'){
      fill(g,[[124,133],[123,117],[130,123],[138,135]],horn,2.2);
      fill(g,[[183,133],[194,116],[195,127],[191,139]],horn,2.2);
      line(g,[[138,132],[155,135],[176,131]],'#40342b',2.5);
    }
  }

  function wings(g,id) {
    const dragon = id === 'dragon';
    const shades = dragon ? ['#ad9a72','#7f7657','#514a3b'] : ['#876878','#604650','#402f3e'];
    const rim = dragon ? '#c4ae80' : '#a78187';
    for (const side of [-1,1]) {
      g.save();
      g.translate(160,0);
      g.scale(side,1);
      const wrist=[76,dragon?86:78];
      const first=[149,dragon?106:88],second=[138,dragon?182:169],third=[103,dragon?223:210];
      g.beginPath();
      g.moveTo(35,169);
      g.bezierCurveTo(50,145,50,112,...wrist);
      g.quadraticCurveTo(115,dragon?66:60,...first);
      g.quadraticCurveTo(126,123,...second);
      g.quadraticCurveTo(120,166,...third);
      g.quadraticCurveTo(76,182,60,219);
      g.quadraticCurveTo(53,186,35,169);
      g.closePath();
      ArtPaint.surface(g,[35,65,149,223],shades);
      ArtPaint.outline(g,ink,4.2);
      for (const tip of [first,second,third,[60,219]]) {
        g.beginPath();
        g.moveTo(...wrist);
        g.quadraticCurveTo((tip[0]+wrist[0])*.5+8,(tip[1]+wrist[1])*.5-10,...tip);
        ArtPaint.outline(g,'#3c2b2b',3.35);
      }
      line(g,[[43,159],[52,138],[62,111],wrist,[100,78],[123,82]],rim,2);
      fill(g,[[72,92],[70,80],[78,66],[82,80],[80,89]],horn,2.4);
      g.restore();
    }
  }

  function build(id) {
    const palette = races[id];
    return {
      head: layer(g=>head(g,palette,id)),
      legs: layer(feet),
      torso: layer(g=>chest(g,palette)),
      upperL: limb('L',palette),
      upperR: limb('R',palette),
      foreL: forearm('L',palette),
      foreR: forearm('R',palette),
      handL: hand('L',palette),
      handR: hand('R',palette),
      back: id === 'demon' || id === 'dragon' ? layer(g=>wings(g,id)) : null
    };
  }

  return { build };
})();
