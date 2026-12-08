// Try to Live: separate character wardrobe and original pixel-art curtain.
(async function characterWardrobe(){
 const oldButton=$('knightEquip');
 const battle=document.querySelector('main');
 oldButton.closest('.group').remove();

 // Put the existing view and sword controls together above the battlefield.
 // Move nodes, never clone them: existing IDs, listeners, and values stay intact.
 const viewGroup=$('views').closest('.group'), weaponGroup=$('weaponOn').closest('.group');
 const quick=document.createElement('section');quick.className='panel ttl-battle-quick';quick.setAttribute('aria-label','Góc nhìn và vũ khí');
 viewGroup.classList.add('ttl-quick-view');weaponGroup.classList.add('ttl-quick-weapon');
 const weaponColumns=document.createElement('div');weaponColumns.className='ttl-weapon-columns';
 const grips=document.createElement('div'),adjust=document.createElement('div');
 grips.className='ttl-weapon-grips';adjust.className='ttl-weapon-adjust';
 grips.append($('weaponOn').closest('.checks'),$('moveWeapon').closest('.row'),$('detachA').closest('.row'),$('weaponHint'));
 adjust.append(weaponGroup.querySelector('label[for="weaponAngle"]'),$('weaponAngle'),weaponGroup.querySelector('label[for="weaponSize"]'),$('weaponSize'),$('weaponReset').closest('.row'));
 weaponColumns.append(grips,adjust);weaponGroup.querySelector('h2').after(weaponColumns);
 const instructions=document.createElement('details');instructions.className='ttl-weapon-help';
 const summary=document.createElement('summary');summary.textContent='Hướng dẫn chỉnh kiếm';instructions.append(summary);
 for(const p of [...weaponGroup.querySelectorAll(':scope > p')])instructions.append(p);
 weaponGroup.append(instructions);quick.append(viewGroup,weaponGroup);battle.prepend(quick);
 const quickStyle=document.createElement('style');quickStyle.textContent=`
 .ttl-battle-quick{grid-column:1/-1;display:grid;grid-template-columns:minmax(200px,245px) minmax(0,1fr);align-items:start;gap:0}
 .ttl-battle-quick .group{padding:13px 16px;border-bottom:0;min-width:0}
 .ttl-battle-quick .ttl-quick-view{border-right:1px solid #343c40;align-self:stretch}
 .ttl-battle-quick h2{margin-bottom:8px}
 .ttl-battle-quick button{padding:7px 9px;font-size:13px}
 .ttl-weapon-columns{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
 .ttl-weapon-columns>div{min-width:0}
 .ttl-weapon-columns label{margin:4px 0}
 .ttl-weapon-grips .checks{margin-bottom:7px}
 .ttl-weapon-grips #weaponHint{margin-top:6px}
 .ttl-weapon-adjust input[type=range]{margin:0 0 5px}
 .ttl-weapon-adjust .row{margin-top:4px}
 .ttl-weapon-help{margin-top:7px;font-size:12px;color:#a5b1b4}
 .ttl-weapon-help summary{cursor:pointer}
 @media(max-width:820px){.ttl-battle-quick{grid-template-columns:minmax(0,1fr)}.ttl-battle-quick .ttl-quick-view{border-right:0;border-bottom:1px solid #343c40}.ttl-battle-quick .group{padding:12px}.ttl-weapon-columns{gap:10px}}
 @media(max-width:480px){.ttl-weapon-columns{grid-template-columns:minmax(0,1fr)}}
 `;document.head.append(quickStyle);

 const style=document.createElement('style');
 style.textContent=`
 .ttl-nav{display:flex;max-width:1400px;margin:0 auto;padding:14px 22px 0;gap:8px}
 .ttl-nav button{flex:0 1 200px;font-weight:700;letter-spacing:.08em}
 main[hidden],.ttl-wardrobe[hidden],.ttl-pixel-curtain[hidden]{display:none!important}
 .ttl-wardrobe{grid-template-columns:minmax(0,1fr) 300px}
 .ttl-dress-stage{position:relative;width:100%;max-width:640px;height:clamp(300px,57vh,510px);margin:auto;overflow:hidden;background:#22282a}
 .ttl-dress-stage canvas{position:absolute;inset:0;width:100%;height:100%}
 .ttl-pixel-curtain{z-index:2;image-rendering:pixelated;pointer-events:none}
 .ttl-outfits{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:14px}
 .ttl-outfits button{min-width:0;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:8px;flex:none}
 .ttl-outfits img{width:100%;height:120px;object-fit:contain;image-rendering:pixelated}
 .ttl-outfits button:disabled,.ttl-nav button:disabled,.ttl-preview-views button:disabled{opacity:.65;cursor:wait}
 .ttl-outfit-state{font-size:11px;min-height:15px;color:#d5b77d}
 .ttl-preview-views{padding:12px 16px}
 @media(max-width:820px){.ttl-nav{padding:12px 12px 0}.ttl-nav button{flex:1}.ttl-wardrobe{grid-template-columns:1fr}.ttl-dress-stage{height:clamp(300px,50vh,440px)}.ttl-outfits img{height:100px}}
 `;
 document.head.append(style);
 const nav=document.createElement('nav');nav.className='ttl-nav';nav.setAttribute('aria-label','Menu chính');
 nav.innerHTML='<button type="button" class="active" aria-pressed="true" data-screen="battle">CHIẾN ĐẤU</button><button type="button" aria-pressed="false" data-screen="character">NHÂN VẬT</button><button type="button" aria-pressed="false" data-screen="monster">MONSTER</button>';
 const wardrobe=document.createElement('main');wardrobe.className='ttl-wardrobe';wardrobe.hidden=true;
 wardrobe.innerHTML='<section class="panel"><div class="stagehead"><span>NHÂN VẬT</span><span id="ttl-equipped-name">Đang tải Knight Sừng</span></div><div class="ttl-dress-stage"><canvas id="ttl-character-preview" aria-label="Xem nhân vật trong phòng thay đồ"></canvas><canvas class="ttl-pixel-curtain" id="ttl-pixel-curtain" aria-hidden="true" hidden></canvas></div><div class="row ttl-preview-views"><button type="button" class="active" data-preview-view="0" aria-pressed="true">Trước 3/4 · hướng trái</button><button type="button" data-preview-view="1" aria-pressed="false">Sau 3/4 · hướng trái</button></div></section><aside class="panel side"><h2>Thay trang bị</h2><p>Chọn trực tiếp bộ muốn mặc.</p><div class="ttl-outfits"></div><p id="ttl-wardrobe-note" aria-live="polite">Đang tải trang bị...</p></aside>';
 const combatLink=document.createElement('a');combatLink.href='./combat.html';combatLink.textContent='TEST CƠ CHẾ';combatLink.style.cssText='display:flex;align-items:center;justify-content:center;flex:0 1 200px;padding:9px 12px;text-decoration:none;color:#ffe5b8;background:#3c3327;border:1px solid #a58a5c;border-radius:6px;font-weight:700;font-size:13px;text-align:center';nav.append(combatLink);
 battle.before(nav,wardrobe);
 const monsterPage=document.createElement('main');monsterPage.className='ttl-wardrobe';monsterPage.hidden=true;
 monsterPage.innerHTML='<section class="panel"><div class="stagehead"><span id="ttl-monster-number">MONSTER 001</span><span id="ttl-monster-name">Cursed Knight</span></div><div class="ttl-dress-stage"><canvas id="ttl-monster-preview" aria-label="Xem Cursed Knight"></canvas></div><div class="row ttl-preview-views"><button type="button" class="active" data-monster-view="0" aria-pressed="true">Trước 3/4</button><button type="button" data-monster-view="1" aria-pressed="false">Sau 3/4</button></div></section><aside class="panel side"><div class="group"><h2>Danh sách monster</h2><div class="ttl-outfits"><button type="button" class="active" data-monster-id="cursed" aria-pressed="true" disabled><img id="ttl-monster-thumb" alt="" hidden><strong>001 · Cursed Knight</strong></button><button type="button" data-monster-id="dark" aria-pressed="false" disabled><img id="ttl-dark-monster-thumb" alt="" hidden><strong>002 · Dark Knight</strong></button></div><p id="ttl-monster-status" aria-live="polite">Đang tải atlas...</p><button type="button" id="ttl-monster-select" disabled>Dùng làm đối thủ</button></div></aside>';
 wardrobe.after(monsterPage);
 const monsterCanvas=$('ttl-monster-preview'),monsterPg=monsterCanvas.getContext('2d'),monsterViews=[...monsterPage.querySelectorAll('[data-monster-view]')],monsterButton=$('ttl-monster-select');
 let monsterView=0,monsterEdit='auto',monsterDrag=null,monsterGeometry=null;
 const MONSTER_SESSION_KEY='ttl.selected-monster.v1';
 const monsterCatalog={cursed:{name:'Cursed Knight',number:'001',thumb:'ttl-monster-thumb',sprites:null},dark:{name:'Dark Knight',number:'002',thumb:'ttl-dark-monster-thumb',sprites:null}};
 const monsterCards=[...monsterPage.querySelectorAll('[data-monster-id]')];
 const monsterWeaponBox=document.createElement('div');monsterWeaponBox.className='group';monsterWeaponBox.innerHTML='<h2>Vũ khí Monster</h2><select id="ttl-monster-weapon"><option value="sword">Kiếm</option><option value="staff">Trượng</option><option value="greatsword">Greatsword</option><option value="rapier">Rapier</option></select><p>Idle / Normal / Heavy dùng chung rig theo vũ khí.</p>';monsterPage.querySelector('aside').append(monsterWeaponBox);
 const monsterWeaponSelect=$('ttl-monster-weapon');monsterWeaponSelect.value=monsterWeapon;
 monsterWeaponSelect.onchange=()=>{monsterWeapon=validWeapon(monsterWeaponSelect.value);try{sessionStorage.setItem(MONSTER_WEAPON_KEY,monsterWeapon);}catch(e){}monsterDrag=null;syncMonsterEditor();renderPreview();};
 let monsterId='cursed',monsterLoading=true;
 function saveMonsterSelection(){try{sessionStorage.setItem(MONSTER_SESSION_KEY,JSON.stringify({id:monsterId,enabled:monsterSelected}));}catch(e){}}
 function chooseMonster(id,save=true){
  if(!monsterCatalog[id]?.sprites)return;
  monsterId=id;monsterSprites=monsterCatalog[id].sprites;monsterDrag=null;
  enemyHurtClock=null;activeAttackSide='player';setMode('idle');update();syncMonster();
  if(save)saveMonsterSelection();renderPreview();
 }
 for(const card of monsterCards)card.onclick=()=>chooseMonster(card.dataset.monsterId);
 const editBox=document.createElement('div');editBox.className='group';
 editBox.innerHTML='<h2>Chỉnh tay / kiếm monster</h2><p>Kéo tay hoặc kiếm trực tiếp trên hình. Chỉnh riêng từng góc nhìn.</p><div class="row"><button data-monster-edit="auto" class="active">Tự chọn</button><button data-monster-edit="sword">Kéo kiếm</button></div><div class="row"><button data-monster-edit="0">Kéo tay A</button><button data-monster-edit="1">Kéo tay B</button></div><div class="row"><button data-monster-edit="attach0">Gắn tay A</button><button data-monster-edit="attach1">Gắn tay B</button></div><div class="row"><button id="ttl-monster-detach0">Tháo tay A</button><button id="ttl-monster-detach1">Tháo tay B</button></div><label for="ttl-monster-angle">Góc kiếm <span id="ttl-monster-angle-out"></span></label><input type="range" id="ttl-monster-angle" min="-360" max="360" step="1"><label for="ttl-monster-size">Kích thước kiếm <span id="ttl-monster-size-out"></span></label><input type="range" id="ttl-monster-size" min=".15" max="1.5" step=".01"><label for="ttl-monster-handsize">Kích thước tay <span id="ttl-monster-handsize-out"></span></label><input type="range" id="ttl-monster-handsize" min=".2" max="1.5" step=".01"><label for="ttl-monster-layer0">Lớp tay A</label><select id="ttl-monster-layer0"><option value="auto">Tự động</option><option value="0">Sau thân</option><option value="1">Trước thân, sau kiếm</option><option value="2">Trước kiếm</option></select><label for="ttl-monster-layer1">Lớp tay B</label><select id="ttl-monster-layer1"><option value="auto">Tự động</option><option value="0">Sau thân</option><option value="1">Trước thân, sau kiếm</option><option value="2">Trước kiếm</option></select><label for="ttl-monster-order">Tay nằm trên</label><select id="ttl-monster-order"><option value="A">Tay A</option><option value="B">Tay B</option></select><p id="ttl-monster-grip-note" aria-live="polite"></p><button id="ttl-monster-reset">Reset góc hiện tại</button><p>Thông số tự lưu trên trình duyệt.</p>';
 monsterPage.querySelector('aside').append(editBox);
 monsterCanvas.style.touchAction='none';
 const editButtons=[...editBox.querySelectorAll('[data-monster-edit]')];
 function setMonsterEdit(m){monsterEdit=m;for(const b of editButtons)b.classList.toggle('active',b.dataset.monsterEdit===m);syncMonsterEditor();}
 function syncMonsterEditor(){
  const r=monsterRig[monsterView],w=monsterWeapon==='sword'?r.weapon:withActorWeapon(monsterWeapon,()=>newWeapon(monsterView,true,monsterView===0?-1:1));
  editBox.querySelectorAll('button,input,select').forEach(el=>el.disabled=monsterWeapon!=='sword');
  for(const [id,value,label] of [['angle',w.angle,Math.round(w.angle)+'°'],['size',w.size,Math.round(w.size*100)+'%'],['handsize',r.handSize,Math.round(r.handSize*100)+'%']]){$('ttl-monster-'+id).value=value;$('ttl-monster-'+id+'-out').textContent=label;}
  for(let k=0;k<2;k++){$('ttl-monster-layer'+k).value=r.layer.hands[k];$('ttl-monster-detach'+k).disabled=monsterWeapon!=='sword'||!w.attach[k];}
  $('ttl-monster-order').value=r.layer.top;
  $('ttl-monster-grip-note').textContent=monsterEdit.startsWith('attach')?'Bấm điểm trên cán kiếm để gắn tay '+(monsterEdit==='attach0'?'A':'B')+'.':'Tay A: '+(w.attach[0]?'đã gắn':'tự do')+' · Tay B: '+(w.attach[1]?'đã gắn':'tự do');
 }
 function monsterChanged(){saveMonsterRig();if(selectedWeapon==='sword'&&monsterView===0){weapons[0]=newWeapon(0);updateWeapon();}syncMonsterEditor();renderPreview();}
 function monsterPoint(e){const rect=monsterCanvas.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top];}
 function detachMonsterHand(k){const r=monsterRig[monsterView],g=monsterGeometry;if(r.weapon.attach[k]&&g){const [x,y]=toWorld(...r.weapon.attach[k],g.weapon);r.hands[k]=[(x-g.cx)/g.h,(y-g.cy)/g.h];}r.weapon.attach[k]=null;}
 for(const b of editButtons)b.onclick=()=>setMonsterEdit(b.dataset.monsterEdit);
 for(let k=0;k<2;k++){
  $('ttl-monster-detach'+k).onclick=()=>{detachMonsterHand(k);setMonsterEdit('auto');monsterChanged();};
  $('ttl-monster-layer'+k).onchange=e=>{monsterRig[monsterView].layer.hands[k]=e.target.value;monsterChanged();};
 }
 $('ttl-monster-order').onchange=e=>{monsterRig[monsterView].layer.top=e.target.value;monsterChanged();};
 for(const id of ['angle','size','handsize'])$('ttl-monster-'+id).oninput=e=>{const r=monsterRig[monsterView];if(id==='handsize')r.handSize=+e.target.value;else r.weapon[id]=+e.target.value;monsterChanged();};
 $('ttl-monster-reset').onclick=()=>{monsterRig[monsterView]=defaultMonsterRig(monsterView);setMonsterEdit('auto');monsterChanged();};
 monsterCanvas.addEventListener('pointerdown',e=>{
  if(monsterWeapon!=='sword'||!monsterSprites||!monsterGeometry||e.button!==0)return;
  const [x,y]=monsterPoint(e),g=monsterGeometry,r=monsterRig[monsterView],w=r.weapon;
  const uv=toLocal(x,y,g.weapon);
  if(monsterEdit.startsWith('attach')){
   if(uv.some(p=>p<0||p>1))return;
   const k=+monsterEdit.slice(-1);w.attach[k]=uv;setMonsterEdit('auto');monsterChanged();return;
  }
  let target=monsterEdit;
  if(target==='auto'){
   const hits=g.hits.slice().reverse().filter(p=>Math.hypot(x-p.x,y-p.y)<=p.radius);
   if(hits.length)target=String(hits[0].k);
   else if(uv.every(p=>p>=0&&p<=1)&&alpha&&mask.width&&mask.height&&alpha[(Math.min(mask.height-1,Math.floor(uv[1]*mask.height))*mask.width+Math.min(mask.width-1,Math.floor(uv[0]*mask.width)))*4+3]>25)target='sword';
   else return;
  }
  if(target==='sword')monsterDrag={target,dx:x-g.weapon.x,dy:y-g.weapon.y,id:e.pointerId};
  else{const k=+target;detachMonsterHand(k);monsterDrag={target,dx:x-(g.cx+r.hands[k][0]*g.h),dy:y-(g.cy+r.hands[k][1]*g.h),id:e.pointerId};}
  monsterCanvas.setPointerCapture(e.pointerId);e.preventDefault();monsterChanged();
 });
 monsterCanvas.addEventListener('pointermove',e=>{
  const d=monsterDrag,g=monsterGeometry;if(!d||d.id!==e.pointerId||!g)return;
  const [x,y]=monsterPoint(e),r=monsterRig[monsterView],nx=(x-d.dx-g.cx)/g.h,ny=(y-d.dy-g.cy)/g.h;
  if(d.target==='sword'){r.weapon.x=nx;r.weapon.y=ny;}else r.hands[+d.target]=[nx,ny];monsterChanged();e.preventDefault();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])monsterCanvas.addEventListener(event,e=>{if(monsterDrag?.id===e.pointerId){monsterDrag=null;saveMonsterRig();}});
 syncMonsterEditor();
 function syncMonster(){
  const entry=monsterCatalog[monsterId];
  $('ttl-monster-number').textContent='MONSTER '+entry.number;$('ttl-monster-name').textContent=entry.name;monsterCanvas.setAttribute('aria-label','Xem '+entry.name);
  for(const card of monsterCards){const item=monsterCatalog[card.dataset.monsterId],on=card.dataset.monsterId===monsterId;card.disabled=!item.sprites;card.classList.toggle('active',on);card.setAttribute('aria-pressed',String(on));}
  monsterButton.disabled=!monsterSprites;monsterButton.textContent=monsterSelected?'Dùng Knight Sừng đối luyện':'Dùng làm đối thủ';
  $('ttl-monster-status').textContent=!monsterSprites?(monsterLoading?'Đang tải atlas...':'Không tải được atlas monster.'):monsterSelected?'Đang dùng '+entry.name+' trong chiến đấu.':'Đang dùng Knight Sừng đối luyện.';
 }
 monsterButton.onclick=()=>{if(!monsterSprites)return;monsterSelected=!monsterSelected;enemyHurtClock=null;activeAttackSide='player';setMode('idle');update();syncMonster();saveMonsterSelection();};
 for(const button of monsterViews)button.onclick=()=>{monsterView=+button.dataset.monsterView;monsterDrag=null;setMonsterEdit('auto');for(const q of monsterViews){const on=q===button;q.classList.toggle('active',on);q.setAttribute('aria-pressed',String(on));}renderPreview();};
 const preview=$('ttl-character-preview'), pg=preview.getContext('2d'), curtain=$('ttl-pixel-curtain'), cg=curtain.getContext('2d'), note=$('ttl-wardrobe-note');
 const hornedCard=document.createElement('button');hornedCard.type='button';hornedCard.dataset.outfit='horned';hornedCard.setAttribute('aria-pressed','false');hornedCard.innerHTML='<img alt="" id="ttl-horned-thumb" hidden><strong>Knight Sừng</strong><span class="ttl-outfit-state">Đang tải...</span>';wardrobe.querySelector('.ttl-outfits').append(hornedCard);
 const greatCard=document.createElement('button');greatCard.type='button';greatCard.dataset.outfit='greathelm';greatCard.setAttribute('aria-pressed','false');greatCard.innerHTML='<img alt="" id="ttl-greathelm-thumb" hidden><strong>Great Helm</strong><span class="ttl-outfit-state">Đang tải...</span>';wardrobe.querySelector('.ttl-outfits').append(greatCard);
 const silverCard=document.createElement('button');silverCard.type='button';silverCard.dataset.outfit='silver';silverCard.setAttribute('aria-pressed','false');silverCard.innerHTML='<img alt="" id="ttl-silver-thumb" hidden><strong>Knight Bạch Ngân</strong><span class="ttl-outfit-state">Đang tải...</span>';wardrobe.querySelector('.ttl-outfits').append(silverCard);
 const azureCard=document.createElement('button');azureCard.type='button';azureCard.dataset.outfit='azure';azureCard.setAttribute('aria-pressed','false');azureCard.innerHTML='<img alt="" id="ttl-azure-thumb" hidden><strong>Azure Knight</strong><span class="ttl-outfit-state">Đang tải...</span>';wardrobe.querySelector('.ttl-outfits').append(azureCard);
 const navButtons=[...nav.querySelectorAll('button')], cards=[...wardrobe.querySelectorAll('[data-outfit]')], views=[...wardrobe.querySelectorAll('[data-preview-view]')];
 const outfitNames={horned:'Knight Sừng',greathelm:'Great Helm',silver:'Knight Bạch Ngân',azure:'Azure Knight'};
 let outfitId='horned',originalKnightSprites=null,hornedSprites=null,hornedFailed=false,greatSprites=null,greatFailed=false,silverSprites=null,silverFailed=false,azureSprites=null,azureFailed=false;
 const OUTFIT_SESSION_KEY='ttl.player-outfit.v1';
 function outfitSprites(id){return ({horned:hornedSprites,greathelm:greatSprites,silver:silverSprites,azure:azureSprites})[id]||null;}
 let screen='battle',previewView=0,busy=false,ready=false,armorReady=false,changed=false;
 const isImage=im=>im&&im.complete&&im.naturalWidth;
 // Equipment selection changes the player outfit; monster weapon selection remains independent.
 const weaponBox=document.createElement('div');weaponBox.className='group';
 weaponBox.innerHTML='<h2>Vũ khí</h2><div class="ttl-outfits ttl-player-weapons"><button type="button" data-player-weapon="sword"><img alt="" /><strong>Kiếm</strong><span class="ttl-outfit-state"></span></button><button type="button" data-player-weapon="staff" disabled><img alt="" /><strong>Trượng</strong><span class="ttl-outfit-state"></span></button><button type="button" data-player-weapon="greatsword" disabled><img alt="" /><strong>Greatsword</strong><span class="ttl-outfit-state"></span></button><button type="button" data-player-weapon="rapier" disabled><img alt="" /><strong>Rapier</strong><span class="ttl-outfit-state"></span></button></div><p id="ttl-weapon-note" aria-live="polite"></p>';
 wardrobe.querySelector('aside').append(weaponBox);
 const weaponCards=[...weaponBox.querySelectorAll('[data-player-weapon]')];
 weaponCards[0].querySelector('img').src=swordImg.src;
 weaponCards[1].querySelector('img').src=staffImg.src;
 weaponCards[2].querySelector('img').src=greatswordImg.src;
 weaponCards[3].querySelector('img').src=rapierImg.src;
 function syncWeaponCards(){for(const b of weaponCards){const on=b.dataset.playerWeapon===selectedWeapon;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));b.querySelector('.ttl-outfit-state').textContent=on?'Đang trang bị':'Chọn';b.disabled=busy||(b.dataset.playerWeapon==='staff'&&!isImage(staffImg))||(b.dataset.playerWeapon==='greatsword'&&!isImage(greatswordImg))||(b.dataset.playerWeapon==='rapier'&&!isImage(rapierImg));}
 $('ttl-weapon-note').textContent='Đang dùng: '+(selectedWeapon==='rapier'?'Rapier':selectedWeapon==='greatsword'?'Greatsword':selectedWeapon==='staff'?'Trượng':'Kiếm')+'.';}
 for(const b of weaponCards)b.onclick=()=>{if(busy||b.disabled)return;selectPlayerWeapon(b.dataset.playerWeapon);changed=true;syncWeaponCards();renderPreview();};
 staffImg.decode().then(()=>{syncWeaponCards();renderPreview();}).catch(()=>{$('ttl-weapon-note').textContent='Không tải được ảnh trượng.';});
 greatswordImg.decode().then(()=>{syncWeaponCards();renderPreview();}).catch(()=>{$('ttl-weapon-note').textContent='Không tải được ảnh Greatsword.';});
 rapierImg.decode().then(()=>{syncWeaponCards();renderPreview();}).catch(()=>{$('ttl-weapon-note').textContent='Không tải được ảnh Rapier.';});
 syncWeaponCards();

 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 // Suspend only the battle renderer while the separate wardrobe is displayed.
 const battleDraw=draw;
 draw=function(ts){
  if(screen!=='battle'){last=ts;requestAnimationFrame(draw);return;}
  battleDraw(ts);
 };
 function setScreen(next){
  if(busy||next===screen)return;
  if(next==='battle'){
   if(!changed){enterBattlefield();}else{
   if(['attack','heavy','hurt','ko'].includes(mode)){weapons[view]=newWeapon(view);updateWeapon();}
   enemyHurtClock=null;activeAttackSide='player';enterBattlefield();changed=false;}
  }
  if(next==='character'){previewView=0;for(const b of views){const on=Number(b.dataset.previewView)===0;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));}}
  screen=next;battle.hidden=next!=='battle';wardrobe.hidden=next!=='character';monsterPage.hidden=next!=='monster';
  for(const b of navButtons){const on=b.dataset.screen===next;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));}
  last=0;
  if(next!=='battle')renderPreview();
 }
 nav.addEventListener('click',e=>{const b=e.target.closest('[data-screen]');if(b)setScreen(b.dataset.screen);});
 // Independent canvas; no battlefield, enemy, platforms or combat state in this preview.
 function renderPreview(){
  if(screen==='battle')return;
  const isMonster=screen==='monster',canvas=isMonster?monsterCanvas:preview,pg=isMonster?monsterPg:preview.getContext('2d');
  const rect=canvas.getBoundingClientRect(),W=rect.width,H=rect.height,dpr=window.devicePixelRatio||1;
  if(!W||!H)return;
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
  pg.setTransform(dpr,0,0,dpr,0,0);pg.imageSmoothingEnabled=false;
  pg.fillStyle='#22282a';pg.fillRect(0,0,W,H);
  const v=isMonster?monsterView:previewView,skin=isMonster?monsterSprites:playerSprites();if(!skin)return;const body=skin[v];
  if(!isImage(body))return;
  const bodyScale=body.ttlHeightScale||1,h=Math.min(H*.83,W*.68,H*.88/bodyScale),cx=W/2,base=H*.91,cy=base-h/2,weaponId=isMonster?monsterWeapon:selectedWeapon,wp=fitActorWeapon(withActorWeapon(weaponId,()=>weaponId==='sword'&&isMonster?JSON.parse(JSON.stringify(monsterRig[v].weapon)):newWeapon(v,undefined,isMonster?(v===0?-1:1):-1)),skin,v,isMonster?(v===0?-1:1):-1,weaponId),a=wp.angle*Math.PI/180,sz=h*wp.size,wx=cx+wp.x*h,wy=cy+wp.y*h;
  const staffReady=weaponId==='staff',rig=weaponId==='sword'&&(isMonster||v===0)?monsterRig[v]:null,layer=rig?rig.layer:layers[v];
  if(!isMonster){pg.save();pg.translate(cx*2,0);pg.scale(-1,1);}
  if(isMonster)monsterGeometry={cx,cy,h,weapon:{x:wx,y:wy,size:sz,c:Math.cos(a),s:Math.sin(a),angle:a},hits:[]};
  function hand(k){
   const im=skin[2+k];if(!isImage(im))return;
   const p=fitActorHand(rig?rig.hands[k]:defaults[v][k],skin,v,k);let x=cx+p[0]*h,y=cy+p[1]*h;
   if(wp.attach[k]){const u=(wp.attach[k][0]-PIVOT[0])*sz, q=(wp.attach[k][1]-PIVOT[1])*sz;x=wx+u*Math.cos(a)-q*Math.sin(a);y=wy+u*Math.sin(a)+q*Math.cos(a);}
   const hh=h*.188*(rig?rig.handSize:DEFAULT_HAND_SIZE),ww=hh*im.naturalWidth/im.naturalHeight;pg.drawImage(im,x-ww/2,y-hh/2,ww,hh);if(isMonster)monsterGeometry.hits.push({k,x,y,radius:Math.max(ww,hh)*.56});
  }
  function handsAt(n){for(const k of (layer.top==='A'?[1,0]:[0,1])){const choice=layer.hands[k],staffReady=v===1&&weaponId==='staff',depth=choice==='auto'?(k===1&&staffReady?0:k===0||wp.attach[1]?2:0):+choice;if(depth===n)hand(k);}}
  const weaponArt=weaponImage(weaponId);function drawWeapon(){if(isImage(weaponArt)){pg.save();pg.translate(wx,wy);pg.rotate(a);pg.drawImage(weaponArt,-PIVOT[0]*sz,-PIVOT[1]*sz,sz,sz);pg.restore();}}
  if(staffReady&&v===0)drawWeapon();if(!staffReady||v===1)handsAt(0);const bh=h*bodyScale,bw=bh*body.naturalWidth/body.naturalHeight;pg.drawImage(body,cx-bw/2,base-bh,bw,bh);if(staffReady&&v===0){for(const k of (layer.top==='A'?[1,0]:[0,1]))hand(k);}else{handsAt(1);drawWeapon();handsAt(2);}
  if(!isMonster)pg.restore();
 }
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(renderPreview):null;
 if(ro){ro.observe(preview);ro.observe(monsterCanvas);}else window.addEventListener('resize',renderPreview);
 for(const b of views)b.onclick=()=>{if(busy)return;previewView=+b.dataset.previewView;for(const q of views){const on=q===b;q.classList.toggle('active',on);q.setAttribute('aria-pressed',String(on));}renderPreview();};
 function syncCards(){
  for(const b of cards){const id=b.dataset.outfit,on=id===outfitId&&!!knightSprites;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));b.querySelector('.ttl-outfit-state').textContent=on?'Đang mặc':id==='horned'&&!hornedSprites?(hornedFailed?'Không tải được':'Đang tải...'):id==='greathelm'&&!greatSprites?(greatFailed?'Không tải được':'Đang tải...'):id==='silver'&&!silverSprites?(silverFailed?'Không tải được':'Đang tải...'):id==='azure'&&!azureSprites?(azureFailed?'Không tải được':'Đang tải...'):id==='knight'&&!armorReady?'Chưa tải được':'Chưa mặc';b.disabled=busy||!ready||(id==='knight'&&!armorReady)||(id==='horned'&&!hornedSprites)||(id==='greathelm'&&!greatSprites)||(id==='silver'&&!silverSprites)||(id==='azure'&&!azureSprites);}
  $('ttl-equipped-name').textContent=outfitNames[outfitId];
  for(const b of [...navButtons,...views])b.disabled=busy;
  syncWeaponCards();
 }
 // Original, integer-pixel artwork: individually shaded pleats, stepped
 // highlights, gold embroidery, and opaque fabric. No CSS gradients.
 const cloth=document.createElement('canvas');const CW=64,CH=112;cloth.width=CW;cloth.height=CH;const g=cloth.getContext('2d');
 function px(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
 px(0,0,CW,CH,'#29121c');
 for(let x=0;x<CW;x+=8){
  px(x,0,2,CH,'#180e16');px(x+2,0,2,CH,'#421925');px(x+4,0,3,CH,'#6b2735');px(x+7,0,1,CH,'#8d3c45');
  for(let y=10;y<CH-11;y+=17){const shift=(x/8+y)%3===0?1:0;px(x+3+shift,y,1,5,'#79313e');px(x+4+shift,y+5,1,3,'#9b4950');px(x+1,y+9,1,4,'#371620');}
 }
 px(0,0,CW,4,'#1b1118');px(0,4,CW,2,'#a47b40');px(0,6,CW,1,'#d9b66e');px(0,7,CW,2,'#72502f');
 px(0,CH-10,CW,2,'#30141d');px(0,CH-8,CW,2,'#a47b40');px(0,CH-6,CW,2,'#d9b66e');px(0,CH-4,CW,2,'#79542e');px(0,CH-2,CW,2,'#201218');
 for(let x=3;x<CW-4;x+=8){px(x,CH-12,2,2,'#be9553');px(x+2,CH-14,2,2,'#be9553');px(x+4,CH-12,2,2,'#be9553');}
 px(CW-3,9,3,CH-19,'#4f3426');px(CW-2,9,1,CH-19,'#d4ad63');px(CW-1,9,1,CH-19,'#8c632f');
 for(let y=14;y<CH-12;y+=8)px(CW-3,y,1,2,'#c39a52');
 function paintCurtain(p){
  cg.clearRect(0,0,CW*2,CH);cg.imageSmoothingEnabled=false;
  const offset=Math.round((1-p)*CW);
  cg.drawImage(cloth,-offset,0);
  cg.save();cg.translate(CW*2+offset,0);cg.scale(-1,1);cg.drawImage(cloth,0,0);cg.restore();
 }
 function moveCurtain(from,to){
  return new Promise(resolve=>{let start=null;function step(ts){if(start===null)start=ts;const p=Math.min(1,(ts-start)/260);const eased=p*p*(3-2*p);paintCurtain(from+(to-from)*eased);if(p<1)requestAnimationFrame(step);else resolve();}requestAnimationFrame(step);});
 }
 curtain.width=CW*2;curtain.height=CH;
 async function equip(id){
  if(screen!=='character'||busy||!ready||id===outfitId)return;
  const selected=outfitSprites(id);if(!selected)return;
  
  busy=true;syncCards();note.textContent='Đang thay trang bị...';curtain.hidden=false;paintCurtain(0);
  try{
   await moveCurtain(0,1);
   outfitId=id;knightEquipped=true;knightSprites=selected;
    try{sessionStorage.setItem(OUTFIT_SESSION_KEY,id);}catch(e){}
   weapons=[newWeapon(0),newWeapon(1)];attachNext=null;drag=-1;dragOffset=null;updateWeapon();
   changed=true;renderPreview();syncCards();
   await sleep(500);await moveCurtain(1,0);
  }finally{curtain.hidden=true;busy=false;syncCards();note.textContent='Đã mặc: '+outfitNames[outfitId]+'.';}
 }
 for(const b of cards)b.onclick=()=>equip(b.dataset.outfit);
 try{
  await swordImg.decode();
  ready=true;syncCards();renderPreview();
 }catch(e){note.textContent='Không đọc được sprite cơ bản: '+e.message;return;}
 const sheet=new Image();sheet.src=KNIGHT_SHEET_URI;
 const boxes=[[130,73,580,824],[635,73,1063,829],[1177,648,1292,759],[1337,648,1454,759]];
 try{
  await sheet.decode();if(sheet.naturalWidth!==1659||sheet.naturalHeight!==948)throw Error('Unexpected sheet dimensions');
  originalKnightSprites=await Promise.all(boxes.map(async ([x0,y0,x1,y1])=>{
   const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
   g.drawImage(sheet,x0,y0,c.width,c.height,0,0,c.width,c.height);const im=new Image();im.src=c.toDataURL('image/png');await im.decode();return im;
  }));
  armorReady=true;note.textContent='Chọn một bộ để thay. Rèm đóng kín trong 0,5 giây.';
 }catch(e){note.textContent='Không đọc được ảnh giáp: '+e.message;}
 syncCards();renderPreview();
 // Dedicated asset slot for the approved 1596 x 986 atlas. Exact crop, no resampling.
 // Keep the exact original round gauntlet silhouettes and alpha masks.
 // Only their RGB palette changes for the brick-red armor.
 const HORNED_BOXES=[[142,43,630,892],[720,43,1183,892]];
 async function recolorOriginalHand(im,steel=false){
  const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
  const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;g.drawImage(im,0,0);
  const pixels=g.getImageData(0,0,c.width,c.height),d=pixels.data;
  const palette=steel==='azure'?[[28,20,20,25],[65,47,47,56],[110,88,85,98],[155,142,140,153],[200,189,187,199],[235,227,225,233],[255,249,247,250]]:steel==='dark'?[[28,24,22,27],[65,43,38,47],[110,65,59,70],[155,89,81,91],[200,121,111,117],[235,163,150,151],[255,196,183,179]]:steel?[[28,28,26,25],[65,68,53,49],[110,100,81,76],[155,125,105,96],[200,150,129,119],[235,183,161,150],[255,207,185,173]]:[[28,28,22,21],[65,63,30,25],[110,105,47,37],[155,144,67,51],[200,172,83,63],[235,201,110,84],[255,225,149,115]];
  for(let i=0;i<d.length;i+=4){
   if(!d[i+3])continue;
   const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
   if(lum<=28)continue;
   let k=1;while(k<palette.length-1&&lum>palette[k][0])k++;
   const a=palette[k-1],b=palette[k],f=Math.min(1,(lum-a[0])/(b[0]-a[0]));
   for(let ch=0;ch<3;ch++)d[i+ch]=Math.round(a[ch+1]+(b[ch+1]-a[ch+1])*f);
  }
  g.putImageData(pixels,0,0);const out=new Image();out.src=c.toDataURL('image/png');await out.decode();return out;
 }
 async function loadHorned(uri){
  const im=new Image();im.src=uri;await im.decode();
  if(im.naturalWidth!==1596||im.naturalHeight!==986)throw Error('Atlas Knight Sừng sai kích thước.');
  const parts=await Promise.all(HORNED_BOXES.map(async ([x0,y0,x1,y1])=>{
   const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;
   const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,x0,y0,c.width,c.height,0,0,c.width,c.height);
   const sprite=new Image();sprite.src=c.toDataURL('image/png');await sprite.decode();return sprite;
  }));
  if(!originalKnightSprites||originalKnightSprites.length!==4)throw Error('Không tải được bàn tay Knight gốc.');
  const hands=await Promise.all(originalKnightSprites.slice(2,4).map(im=>recolorOriginalHand(im,false)));
  hornedSprites=[...parts,...hands];const thumb=$('ttl-horned-thumb');thumb.src=parts[0].src;thumb.hidden=false;
 }
 // Every player receives the approved atlas from the deployed site.
 try{await loadHorned('knight-horned.webp?v=1');testDefaultSprites=hornedSprites;knightSprites=hornedSprites;knightEquipped=true;outfitId='horned';syncOutfitGrip();note.textContent='Chọn một bộ để thay. Rèm đóng kín trong 0,5 giây.';}
 catch(e){hornedFailed=true;note.textContent='Không tải được Knight Sừng: '+e.message;}
 syncCards();renderPreview();
 // Great Helm: two body sprites only, reusing the original round gauntlet geometry.
 async function loadGreatHelm(){
  const im=new Image();im.src='knight-greathelm.webp?v=1';await im.decode();
  if(im.naturalWidth!==1536||im.naturalHeight!==1024)throw Error('Atlas Great Helm sai kích thước.');
  const boxes=[[165,87,680,977],[824,87,1330,977]];
  const parts=await Promise.all(boxes.map(async ([x0,y0,x1,y1])=>{
   const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;
   const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,x0,y0,c.width,c.height,0,0,c.width,c.height);
   const sprite=new Image();sprite.src=c.toDataURL('image/png');await sprite.decode();return sprite;
  }));
  if(!originalKnightSprites||originalKnightSprites.length!==4)throw Error('Không tải được bàn tay Knight gốc.');
  const hands=await Promise.all(originalKnightSprites.slice(2,4).map(im=>recolorOriginalHand(im,true)));
  greatSprites=[...parts,...hands];const thumb=$('ttl-greathelm-thumb');thumb.src=parts[0].src;thumb.hidden=false;
 }
 try{await loadGreatHelm();if(!knightSprites){testDefaultSprites=greatSprites;knightSprites=greatSprites;knightEquipped=true;outfitId='greathelm';syncOutfitGrip();}}catch(e){greatFailed=true;note.textContent='Không tải được Great Helm: '+e.message;}
 syncCards();renderPreview();
 // Silver Knight: approved armless front/rear sprites and independently rendered original Knight hands.
 try{
  const im=new Image();im.src='knight-silver.webp?v=1';await im.decode();
  if(im.naturalWidth!==1536||im.naturalHeight!==1024)throw Error('Atlas Knight Bạch Ngân sai kích thước.');
  const boxes=[[154,18,693,982],[826,18,1317,982]];
  const parts=await Promise.all(boxes.map(async ([x0,y0,x1,y1])=>{
   const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;
   const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,x0,y0,c.width,c.height,0,0,c.width,c.height);
   const sprite=new Image();sprite.src=c.toDataURL('image/png');await sprite.decode();return sprite;
  }));
  if(!originalKnightSprites||originalKnightSprites.length!==4)throw Error('Không tải được tay Knight gốc.');
  const hands=await Promise.all(originalKnightSprites.slice(2,4).map(async im=>{
   const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
   const p=g.getImageData(0,0,c.width,c.height),d=p.data;
   for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];if(lum<25)continue;const t=Math.min(1,(lum-25)/230);d[i]=Math.round(lum*.96+3*t);d[i+1]=Math.round(lum*.98+4*t);d[i+2]=Math.min(255,Math.round(lum*1.04+6*t));}
   g.putImageData(p,0,0);const out=new Image();out.src=c.toDataURL('image/png');await out.decode();return out;
  }));
  silverSprites=[...parts,...hands];if(!knightSprites){testDefaultSprites=silverSprites;knightSprites=silverSprites;knightEquipped=true;outfitId='silver';syncOutfitGrip();}const thumb=$('ttl-silver-thumb');thumb.src=parts[0].src;thumb.hidden=false;
 }catch(e){silverFailed=true;note.textContent='Không tải được Knight Bạch Ngân: '+e.message;}
 syncCards();renderPreview();
 // Azure Knight: preserve the uploaded 1596 x 986 WebP byte-for-byte, crop at native resolution.
 // The original Knight hand silhouettes and alpha masks are reused; only their metal palette changes.
 try{
  const im=new Image();im.src='knight-azure.webp?v=1';await im.decode();
  if(im.naturalWidth!==1596||im.naturalHeight!==986)throw Error('Atlas Azure Knight sai kích thước.');
  const boxes=[[154,53,670,900],[796,53,1289,900]];
  const parts=await Promise.all(boxes.map(async ([x0,y0,x1,y1],v)=>{
   const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;
   const g=c.getContext('2d');g.imageSmoothingEnabled=false;
   // Normalize the rear atlas to the reference rig's near-arm side before the actor-wide left/right mirror. Native pixels are preserved.
   if(v===1){g.translate(c.width,0);g.scale(-1,1);}
   g.drawImage(im,x0,y0,c.width,c.height,0,0,c.width,c.height);
   // Use the established shared weapon/hand rig; do not apply Azure-only offsets.
   const sprite=new Image();sprite.src=c.toDataURL('image/png');await sprite.decode();return sprite;
  }));
  if(!originalKnightSprites||originalKnightSprites.length!==4)throw Error('Không tải được tay Knight gốc.');
  const hands=await Promise.all(originalKnightSprites.slice(2,4).map(im=>recolorOriginalHand(im,'azure')));
  azureSprites=[...parts,...hands];const thumb=$('ttl-azure-thumb');thumb.src=parts[0].src;thumb.hidden=false;
 }catch(e){azureFailed=true;console.warn('Azure Knight atlas',e);}
 syncCards();renderPreview();
 // Share the selected outfit with the same-tab combat-test iframe, without changing the default opponent.
 try{
  const saved=sessionStorage.getItem(OUTFIT_SESSION_KEY),selected=outfitSprites(saved);
   if(saved==='dark')sessionStorage.removeItem(OUTFIT_SESSION_KEY);
  if(selected){outfitId=saved;knightSprites=selected;knightEquipped=true;syncOutfitGrip();weapons=[newWeapon(0),newWeapon(1)];updateWeapon();}
 }catch(e){}
 syncCards();renderPreview();
 // Monster catalog: keep Cursed Knight; Dark Knight uses the approved new armless body atlas and the exact original Knight hand silhouettes.
 async function loadMonster(id,uri,width,height,boxes,scales=[1,1],useOriginalHands=false){
  const im=new Image();im.src=uri;await im.decode();
  if(im.naturalWidth!==width||im.naturalHeight!==height)throw Error('Atlas sai kích thước.');
  const parts=await Promise.all(boxes.map(async ([x0,y0,x1,y1],i)=>{
   const c=document.createElement('canvas');c.width=x1-x0;c.height=y1-y0;
   const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,x0,y0,c.width,c.height,0,0,c.width,c.height);
   const sprite=new Image();sprite.src=c.toDataURL('image/png');await sprite.decode();
   if(i<2)sprite.ttlHeightScale=scales[i];return sprite;
  }));
  if(useOriginalHands){
   if(!originalKnightSprites||originalKnightSprites.length!==4)throw Error('Không tải được bàn tay Knight gốc.');
   const hands=await Promise.all(originalKnightSprites.slice(2,4).map(im=>recolorOriginalHand(im,'dark')));
   parts.push(...hands);
  }
  const entry=monsterCatalog[id];entry.sprites=parts;const thumb=$(entry.thumb);thumb.src=parts[0].src;thumb.hidden=false;
 }
 const loaded=await Promise.allSettled([
  loadMonster('cursed','cursed-knight.webp?v=1',1596,985,[[50,0,590,930],[665,0,1190,930],[1240,505,1380,658],[1397,505,1540,658]]),
  loadMonster('dark','dark-monster.png?v=3',1596,986,[[116,52,648,892],[696,48,1228,892]],[194/166,194/167],true)
 ]);
 loaded.forEach((r,i)=>{if(r.status==='rejected')console.warn('Monster atlas '+i,r.reason)});
 monsterLoading=false;let saved=null;try{saved=JSON.parse(sessionStorage.getItem(MONSTER_SESSION_KEY))}catch(e){}
 const wanted=monsterCatalog[saved?.id]?.sprites?saved.id:monsterCatalog.cursed.sprites?'cursed':monsterCatalog.dark.sprites?'dark':null;
 monsterSelected=saved?.enabled!==false;
 if(wanted)chooseMonster(wanted,false);else{monsterSelected=false;syncMonster();}
})();
