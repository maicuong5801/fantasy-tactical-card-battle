(() => {
  const $ = id => document.getElementById(id);
  const KEY='ftcb_accounts_v1', SESSION='ftcb_session_v1';
  const cloud = window.supabase?.createClient && window.FTCB_SUPABASE_URL && window.FTCB_SUPABASE_KEY
    ? window.supabase.createClient(window.FTCB_SUPABASE_URL,window.FTCB_SUPABASE_KEY) : null;
  let cloudUser=null, saveQueue=Promise.resolve();
  const authEmail=username=>username.toLowerCase()+'@example.com';
  const safeState=a=>{const copy=JSON.parse(JSON.stringify(a));delete copy.password;return copy;};
  async function cloudSave(){
    if(!cloud||!cloudUser||!account)return;
    const payload={user_id:cloudUser.id,username:account.username,game_state:safeState(account),updated_at:new Date().toISOString()};
    saveQueue=saveQueue.then(async()=>{const {error}=await cloud.from('game_accounts').upsert(payload,{onConflict:'user_id'});if(error)throw error;});
    try{await saveQueue;}catch(e){console.error('Cloud save failed:',e);$('accountError').textContent='Không thể đồng bộ dữ liệu lên máy chủ. Kiểm tra kết nối rồi thử lại.';}
  }
  async function cloudLoad(user){
    const {data,error}=await cloud.from('game_accounts').select('username,game_state').eq('user_id',user.id).maybeSingle();
    if(error)throw error;
    if(!data)return null;
    return {...(data.game_state||{}),username:data.username||data.game_state?.username};
  }
  async function cloudRegister(a){
    const {data,error}=await cloud.auth.signUp({email:authEmail(a.username),password:a.password,options:{data:{username:a.username}}});
    if(error)throw error;
    let user=data.user,session=data.session;
    if(!session){const result=await cloud.auth.signInWithPassword({email:authEmail(a.username),password:a.password});if(result.error)throw result.error;user=result.data.user;}
    cloudUser=user;await cloudSave();
  }
  async function cloudLogin(username,password){
    let result=await cloud.auth.signInWithPassword({email:authEmail(username),password});
    if(result.error){
      const legacy=read()[username];
      if(!legacy||legacy.password!==password)throw result.error;
      const migrated=await cloud.auth.signUp({email:authEmail(username),password,options:{data:{username}}});
      if(migrated.error)throw migrated.error;
      let user=migrated.data.user;
      if(!migrated.data.session){
        const retry=await cloud.auth.signInWithPassword({email:authEmail(username),password});
        if(retry.error)throw retry.error;
        user=retry.data.user;
      }else user=migrated.data.session.user;
      cloudUser=user;account=legacy;await cloudSave();
    }else{
      cloudUser=result.data.user;
      const remote=await cloudLoad(result.data.user);
      if(remote){account=remote;account.username=username;}
      else{
        const legacy=read()[username];
        if(!legacy||legacy.password!==password)throw new Error('Tài khoản chưa có dữ liệu game trên máy chủ.');
        account=legacy;await cloudSave();
      }
    }
    localStorage.setItem(SESSION,username);enterAccount();
  }
  const races={
    human:{name:'Nhân tộc',icon:'♙',skill:'Ý chí sinh tồn',desc:'Khi HP hiện tại ≤ 50% HP tối đa, hồi 1 HP.',look:'Chiến binh cân bằng, dáng người linh hoạt và trang bị kiểu hiệp sĩ.'},
    elf:{name:'Tinh linh',icon:'🏹',skill:'Linh tiễn',desc:'Đòn ATK tiếp theo trong vòng bỏ qua DEF.',look:'Chiến binh thanh mảnh, phong thái nhanh nhẹn, gắn với cung và thiên nhiên.'},
    dwarf:{name:'Người lùn',icon:'🛡',skill:'Thạch phản',desc:'Lần đầu nhận sát thương ATK trong vòng, phản lại 1 sát thương.',look:'Chiến binh thấp, chắc nịch, dáng đứng vững như tảng đá.'},
    orc:{name:'Orc',icon:'⚔',skill:'Cuồng nộ',desc:'Đòn ATK tiếp theo trong vòng gây thêm 1 sát thương.',look:'Chiến binh cơ bắp, dáng vẻ dữ dằn và thiên về sức mạnh.'},
    demon:{name:'Ma tộc',icon:'☠',skill:'Ma ấn',desc:'Chọn 1 đối thủ: mọi ATK của mục tiêu trong vòng giảm 1 sát thương (tối thiểu 0).',look:'Chiến binh mang nét huyền bí, khí chất ma thuật và đáng ngờ.'},
    dragon:{name:'Long tộc',icon:'🐉',skill:'Long uy',desc:'Chọn 1 đối thủ: SPD của mục tiêu giảm 1 trong vòng hiện tại.',look:'Chiến binh mang đặc trưng long tộc, vẻ ngoài mạnh mẽ và uy nghi.'}
  };
  const tiers={gray:{label:'Xám',price:20,main:1},blue:{label:'Xanh',price:50,main:2},gold:{label:'Vàng',price:80,main:3},red:{label:'Đỏ',price:100,main:4}};
  const gearTypes=['helmet','armor','boots','weapon'];
  const gearNames={helmet:['Nồi gang','Xô sắt','Nón lá chiến binh','Mũ bảo hộ lệch','Vương miện giấy'],armor:['Giáp chắp vá','Áo giáp nồi niêu','Áo len bất tử','Giáp da cá sấu','Áo choàng rách'],boots:['Dép tổ ong','Ủng lội ruộng','Giày trái phải lộn','Ủng sắt','Guốc chiến binh'],weapon:['Kiếm rỉ','Chảo chống dính','Cây lau nhà','Rìu cụt','Giáo xiên cá']};
  const typeMeta={helmet:{name:'Mũ',slot:'head',stat:'HP',icon:'🪖'},armor:{name:'Giáp',slot:'body',stat:'HP',icon:'🛡️'},boots:{name:'Giày',slot:'legs',stat:'SPD',icon:'🥾'},weapon:{name:'Vũ khí',slot:'hand',stat:'ATK',icon:'⚔️'}};
  const buffs=[
    ['mày mạnh bằng tao không','Có thể cầm 2 vũ khí. Nếu dùng 2 vũ khí, phải bỏ trống một ô trang bị khác.','dual',0],
    ['mày nghĩ mày mạnh à','Mọi sát thương nhận vào giảm 1.','guard',0],
    ['đố anh bắt được em','SPD +2.','speed',2],
    ['này thì đánh bố mày','Khi nhận đòn chí mạng khiến HP về 0, sống sót với 1 HP và phản toàn bộ sát thương của đòn đó.','reflect',0],
    ['xem kiếm bố mày đây','Nếu vũ khí đang trang bị là kiếm, ATK +1.','sword',1],
    ['vl ông nhìn máu tôi này','HP +5.','health',5],
    ['vl bạn ơi bỏ kiếm xuống','Nếu đối thủ cầm 2 vũ khí, buộc họ bỏ một món do họ tự chọn.','disarm',0],
    ['đấm nhau kh con chos','Cả hai vũ khí bị vô hiệu hóa toàn bộ chỉ số và hiệu ứng; chủ sở hữu buff này được +1 ATK. Không xuất hiện trên vũ khí.','unarmed',1],
    ['bạn nghĩ tôi sợ bạn à','Nếu ATK đối thủ cao hơn, ATK của bạn tăng bằng đối thủ.','equalize',0],
    ['ngờ thế deo nào được','Đối thủ mất 2 HP.','poison',0]
  ];
  const debuffs=[
    ['vl th què','SPD -1.','limp',-1],
    ['mù rồi bu nó ơi','Các đòn ATK luôn được xử lý sau đối thủ.','slowstrike',0],
    ['tôi bị ngoo','ATK -1.','confused',-1],
    ['ăn hại nhưng tự tin','HP +4, SPD -1, ATK -1.','overconfident',0],
    ['trắng dais','Thắng hoặc thua đều mất 10 vàng.','tax',0],
    ['ngoo vượt thời đại','ATK +1 nhưng không thể trang bị vũ khí.','unarmed',1],
    ['chắc deo gì m tày bằng t','Mỗi lần tấn công, bản thân cũng mất 1 HP.','recoil',0],
    ['ui to thế','Nếu HP đối thủ cao hơn bạn, bạn mất 1 HP.','intimidated',0],
    ['tu đi con ơi','Đòn tấn công chỉ gây 1 sát thương.','weak',0],
    ['GAY','HP -1, ATK -1, SPD +1.','gay',0]
  ];
  let account=null,chosenRace=null,spinning=false,selectedShopItem=null,aiHand=[],aiSelected=[],aiRound=1,aiState=null,shopContext='onboarding',selectedGearPlacement=null,selectedGearDetail=null;
  // Capture Shop navigation before other page handlers; this also survives later handler overrides.
  document.addEventListener('click',event=>{
    const button=event.target.closest('#openShopBtn, #characterShopBtn');
    if(!button)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    openHubShop();
  },true);
  const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
  const save=()=>{if(!account)return;const all=read();all[account.username]=account;localStorage.setItem(KEY,JSON.stringify(all));};
  const persist=()=>{save();if(cloudUser)cloudSave();};
  const show=id=>{['accountScreen','rouletteScreen','raceScreen','goldGuideScreen','shopScreen','characterScreen','aiScreen','tutorialResultScreen'].forEach(x=>$(x)?.classList.toggle('hidden',x!==id));};
  const random=a=>a[Math.floor(Math.random()*a.length)];
  const id=()=>Math.random().toString(36).slice(2,10).toUpperCase();
  const money=n=>Number(n||0).toLocaleString('vi-VN')+' vàng';
  function displayAccount(a){$('accountNameDisplay').textContent=a.username;$('accountPasswordDisplay').textContent=a.password;}
  function setWarriorName(value){if(!account?.warrior)return;const name=String(value||'').trim().replace(/\s+/g,' ').slice(0,20)||'Chiến binh';account.warrior.name=name;window.FTCB_WARRIOR_NAME=name;persist();if($('warriorNameInput'))$('warriorNameInput').value=name;if($('homeWarriorNameInput'))$('homeWarriorNameInput').value=name;if($('warriorNameStatus'))$('warriorNameStatus').textContent='Đã lưu tên chiến binh: '+name;if($('homeWarriorNameStatus'))$('homeWarriorNameStatus').textContent='Đã lưu: '+name;if($('characterWarriorName'))$('characterWarriorName').textContent=name;}
  window.FTCB_SET_WARRIOR_NAME=setWarriorName;
  async function createAccount(){
    if(!cloud){$('accountError').textContent='Chưa kết nối được máy chủ tài khoản. Hãy tải lại trang.';return;}
    const all=read();let username;do{username='PLAYER-'+Math.random().toString(36).slice(2,8).toUpperCase()}while(all[username]);
    const password=Array.from(crypto.getRandomValues(new Uint8Array(9)),x=>(x%36).toString(36)).join('').toUpperCase();
    account={username,password,createdAt:Date.now(),gold:100,warrior:null,equipped:{},inventory:[],purchases:[],tutorialDone:false,refundUsed:false};
    $('createAccountBtn').disabled=true;$('accountError').textContent='Đang tạo tài khoản...';
    try{
      await cloudRegister(account);
      save();localStorage.setItem(SESSION,username);
      displayAccount(account);$('credentialPanel').classList.remove('hidden');$('loginPanel').classList.add('hidden');$('accountContinueBtn').classList.remove('hidden');$('accountError').textContent='';
    }catch(e){console.error(e);account=null;$('accountError').textContent='Không tạo được tài khoản: '+(e.message||'Lỗi kết nối');}
    finally{$('createAccountBtn').disabled=false;}
  }
  async function login(){
    const username=$('loginUsername').value.trim().replace(/\s+/g,'').toUpperCase(),password=$('loginPassword').value.trim();
    if(!username||!password){$('accountError').textContent='Nhập tài khoản và mật khẩu.';return;}
    if(!cloud){$('accountError').textContent='Chưa kết nối được máy chủ.';return;}
    $('loginBtn').disabled=true;$('accountError').textContent='Đang đăng nhập...';
    try{await cloudLogin(username,password);$('accountError').textContent='';}
    catch(e){console.error(e);$('accountError').textContent='Đăng nhập thất bại: '+(e.message||'Kiểm tra tài khoản và mật khẩu.');}
    finally{$('loginBtn').disabled=false;}
  }
  async function grantTestHelmetsAutomatically(){
    if(!account||!cloud||(account.username!=='PLAYER-5UFDHF'&&!account.testHelmetPackV1)||account.testHelmetPackV2)return;
    try{
      const refreshed=await cloud.auth.refreshSession();if(refreshed.error)throw refreshed.error;
      const token=refreshed.data.session?.access_token;if(!token)return;
      const response=await fetch('/api/account/test-gear',{method:'POST',headers:{Authorization:'Bearer '+token}});
      const result=await response.json();
      if(response.status===409&&/đã (nhận bộ mũ|được cập nhật)/i.test(result.error||'')){account.testHelmetPackV1=true;account.testHelmetPackV2=true;persist();return;}
      if(!response.ok)throw new Error(result.error||'Không thể cấp trang bị thử nghiệm.');
      account={...result.game_state,username:account.username};account.testHelmetPackV1=true;account.testHelmetPackV2=true;persist();
      if($('characterView')&&!$('characterView').classList.contains('hidden'))renderCharacterScreen();
      const status=$('accountSettingsStatus');if(status)status.textContent='Đã tự động thêm 3 mũ thử nghiệm vào rương đồ.';
    }catch(e){console.error('Automatic test gear grant failed:',e);const status=$('accountSettingsStatus');if(status)status.textContent=e.message||'Không thể tự động cấp mũ thử nghiệm.';}
  }
  function enterAccount(){
    grantTestHelmetsAutomatically();
    grantTestGoldAutomatically();
    account.gold??=100;account.inventory??=[];account.equipped??={};account.purchases??=[];account.tutorialDone??=false;account.refundUsed??=false;if(account.warrior){account.warrior.name=String(account.warrior.name||'Chiến binh').slice(0,20);window.FTCB_WARRIOR_NAME=account.warrior.name;}persist();
    $('accountError').textContent='';
    if(!account.warrior){show('rouletteScreen');return;}
    chosenRace=account.warrior.race;
    if(account.tutorialDone){finishOnboarding();return;}
    if(account.inventory||account.equipped){renderRace();show('raceScreen');}
    else{renderRace();show('raceScreen');}
  }
  function renderRace(){
    const r=races[chosenRace];if(!r)return;
    $('raceIcon').textContent=r.icon;$('raceArt').innerHTML='<svg viewBox="0 0 128 128" role="img" aria-label="'+r.name+'"><use href="/assets/pixel-art.svg#'+chosenRace+'"></use></svg>';$('raceName').textContent=r.name;$('raceLook').textContent=r.look;
    $('raceSkillName').textContent=r.skill;$('raceSkillDesc').textContent=r.desc;if($('warriorNameInput'))$('warriorNameInput').value=account?.warrior?.name||'Chiến binh';
    $('raceStats').innerHTML='<span><b>HP</b> 10</span><span><b>SPD</b> 2</span><span><b>ATK</b> 1</span>';
  }
  function spin(){
    if(spinning)return;spinning=true;$('spinBtn').disabled=true;$('wheelResult').textContent='Đang quay...';
    const keys=Object.keys(races),winner=random(keys),wheel=$('raceWheel');let ticks=0;
    const timer=setInterval(()=>{const key=keys[ticks%keys.length];$('wheelIcon').textContent=races[key].icon;wheel.style.transform='rotate('+(ticks*57)+'deg)';ticks++;
      if(ticks>=28+keys.indexOf(winner)){clearInterval(timer);$('wheelIcon').textContent=races[winner].icon;chosenRace=winner;
        account.warrior={id:'WARRIOR-'+id(),name:'Chiến binh',race:winner,hp:10,maxHp:10,spd:2,atk:1,wins:0,losses:0,reputation:10};
        account.gold=100;account.inventory=[];account.equipped={};account.purchases=[];account.tutorialDone=false;account.refundUsed=false;persist();
        $('wheelResult').textContent='Đã nhận được '+races[winner].name+'!';
        setTimeout(()=>{renderRace();show('raceScreen');spinning=false;$('spinBtn').disabled=false;},500);
      }
    },80);
  }
  function showGoldGuide(){$('guideGold').textContent=money(account.gold);show('goldGuideScreen');}
  function stats(){
    const gear=Object.values(account.equipped||{}),w=account.warrior;
    let hp=10,spd=2,atk=1;
    for(const item of gear){if(item.type==='helmet'||item.type==='armor')hp+=item.mainValue;if(item.type==='boots')spd+=item.mainValue;if(item.type==='weapon')atk+=item.mainValue;
      for(const line of item.lines||[]){if(line.kind==='buff'&&line.code==='speed')spd+=2;if(line.kind==='buff'&&line.code==='health')hp+=5;if(line.kind==='buff'&&line.code==='sword'&&item.sword)atk+=1;if(line.kind==='buff'&&line.code==='overconfident'){}if(line.kind==='debuff'&&line.code==='limp')spd-=1;if(line.kind==='debuff'&&line.code==='confused')atk-=1;if(line.kind==='debuff'&&line.code==='gay'){hp-=1;atk-=1;spd+=1;}if(line.kind==='debuff'&&line.code==='overconfident'){hp+=4;spd-=1;atk-=1;}if(line.kind==='debuff'&&line.code==='unarmed')atk+=1;}
    }
    if(gear.some(x=>x.lines?.some(l=>l.code==='unarmed'&&l.kind==='debuff')))atk=Math.max(1,atk);
    return {hp:Math.max(1,hp),spd:Math.max(0,spd),atk:Math.max(1,atk)};
  }
  function itemLine(kind){
    const pool=kind==='buff'?buffs:debuffs,entry=random(pool);
    return {kind,name:entry[0],desc:entry[1],code:entry[2],value:entry[3]};
  }
  function makeGear(tier){
    const type=random(gearTypes),t=tiers[tier],mainValue=(type==='weapon'||type==='helmet'||type==='armor')?t.main+1:Math.max(1,t.main);
    const guaranteed=tier==='gold'||tier==='red';
    let lines=[];
    if(guaranteed)lines.push(itemLine('buff'));
    else lines.push(itemLine(random(['buff','debuff'])));
    lines.push(itemLine(random(['buff','debuff'])));
    if(lines[0].name===lines[1].name)lines[1]=itemLine('debuff');
    const name=random(gearNames[type]);return {id:id(),type,tier,tierName:t.label,price:t.price,mainValue,mainStat:typeMeta[type].stat,lines,name:name+' · '+t.label,sword:type==='weapon'&&name.includes('Kiếm')};
  }
  function shopGearArt(item){
    if(!item)return '';
    const art=['helmet','armor','boots','weapon'].includes(item.type)?item.type:'armor';
    const rarity=['gray','blue','gold','red'].includes(item.tier)?item.tier:'gray';
    return '<div class="character-gear-card gear-icon-only rarity-'+rarity+' shop-gear-frame"><div class="equipment-catalog-art rarity-'+rarity+'"><svg class="action-illustration equipment-illustration" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href="/assets/pixel-art.svg?v=gear-icons-03#'+art+'"></use></svg></div></div>';
  }
  function renderShop(){
    if(!account)throw new Error('Dữ liệu tài khoản chưa tải xong.');
    account.gold=Number.isFinite(Number(account.gold))?Number(account.gold):100;
    account.equipped=account.equipped&&typeof account.equipped==='object'?account.equipped:{};
    account.inventory=Array.isArray(account.inventory)?account.inventory:[];
    account.inventory.forEach(item=>{if(!Array.isArray(item.lines))item.lines=[];});
    $('shopBackBtn')?.classList.toggle('hidden',shopContext!=='hub');
    $('shopGold').textContent=money(account.gold);
    const eq=account.equipped,inv=account.inventory;
    $('shopEquipment').innerHTML=gearTypes.map(type=>{const slot=typeMeta[type].slot,item=eq[slot];return '<div class="shop-equip-slot"><small>'+typeMeta[type].name.toUpperCase()+'</small><div class="shop-equip-art">'+(item?shopGearArt(item):'')+'</div><b>'+(item?.name||'Chưa trang bị')+'</b><span>'+(item?item.mainStat+' +'+item.mainValue:'Ô trống')+'</span></div>';}).join('');
    $('shopInventory').innerHTML=inv.length?inv.map(item=>'<article class="shop-item"><div class="shop-item-icon">'+shopGearArt(item)+'</div><div class="shop-item-info"><b>'+String(item.name||'Trang bị')+'</b><small>'+String(item.mainStat||'')+' +'+Number(item.mainValue||0)+' · '+String(item.tierName||item.tier||'')+'</small><div class="item-lines">'+item.lines.map((l,n)=>'<span class="'+String(l.kind||'')+'" title="'+String(l.desc||'').replace(/"/g,'&quot;')+'">'+String(l.name||'Thuộc tính')+'</span>'+(item.tier==='red'?'<button class="reroll-line" data-reroll="'+item.id+'" data-line="'+n+'" title="Đổi dòng này · 100 vàng">↻</button>':'')).join('')+'</div></div><div class="shop-item-actions"><button data-equip="'+item.id+'" class="secondary">Trang bị</button><button data-sell="'+item.id+'" class="ghost">Bán '+money(Math.floor((Number(item.price)||0)/2))+'</button></div></article>').join(''):'<p class="muted">Kho đang trống. Trang bị mới mua sẽ xuất hiện tại đây.</p>';
    document.querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>equipItem(b.dataset.equip));
    document.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>sellItem(b.dataset.sell));
    document.querySelectorAll('[data-reroll]').forEach(b=>b.onclick=()=>rerollLine(b.dataset.reroll,Number(b.dataset.line)));
    document.querySelectorAll('[data-buy-tier]').forEach(b=>b.disabled=account.gold<tiers[b.dataset.buyTier].price||inv.length>=3);
    $('shopInventoryCount').textContent=inv.length+'/3';$('shopContinueBtn').disabled=shopContext==='onboarding'&&gearTypes.every(t=>!eq[typeMeta[t].slot]);$('shopContinueBtn').textContent=shopContext==='hub'?'Quay lại menu':account.refundUsed?'Hoàn tất mua sắm, vào game chính →':'Bắt đầu trận làm quen với AI →';
    const s=stats();$('shopPreviewStats').innerHTML='<span>HP <b>'+s.hp+'</b></span><span>SPD <b>'+s.spd+'</b></span><span>ATK <b>'+s.atk+'</b></span>';
  }
  function buy(tier){
    const t=tiers[tier];if(account.gold<t.price){alert('Bạn không đủ vàng.');return;}
    if(account.inventory.length>=3){alert('Kho đã đầy. Hãy trang bị hoặc bán bớt ít nhất một món.');return;}
    const item=makeGear(tier);account.gold-=t.price;account.inventory.push(item);account.purchases.push(item.id);persist();renderShop();
  }
  function equipItem(itemId){
    const i=account.inventory.findIndex(x=>x.id===itemId);if(i<0)return;
    const item=account.inventory[i],slot=typeMeta[item.type].slot,old=account.equipped[slot];
    account.inventory.splice(i,1);if(old)account.inventory.push(old);
    account.equipped[slot]=item;persist();renderShop();
  }
  function rerollLine(itemId,lineIndex){
    const item=account.inventory.find(x=>x.id===itemId);if(!item||item.tier!=='red')return;
    if(account.gold<100){alert('Cần 100 vàng để đổi một dòng thuộc tính.');return;}
    account.gold-=100;item.lines[lineIndex]=itemLine(item.lines[lineIndex].kind);persist();renderShop();
  }
  function sellItem(itemId){
    const i=account.inventory.findIndex(x=>x.id===itemId);if(i<0)return;
    const [item]=account.inventory.splice(i,1);const refund=Math.floor(item.price/2);account.gold+=refund;persist();renderShop();
  }
  let testGoldGrantInFlight=false;
  async function grantTestGoldAutomatically(){
    const status=$('shopGoldStatus');
    const username=String(account?.username||'').trim().toUpperCase();
    if(!['PLAYER-5UFDHF','TEST001'].includes(username)&&!account?.testGoldEligibleV1){
      if(status)status.textContent='Không áp dụng gói thử nghiệm: tài khoản hiện tại là '+(username||'chưa xác định')+'.';
      return;
    }
    if(testGoldGrantInFlight)return;
    if(!cloud){
      if(status)status.textContent='Chưa kết nối Supabase ở trình duyệt; chưa thể nhận vàng.';
      return;
    }
    testGoldGrantInFlight=true;
    if(status)status.textContent='Đang xác minh tài khoản và cấp vàng...';
    try{
      // Let any earlier client save finish before the server performs its authoritative update.
      await saveQueue.catch(()=>{});
      const sessionResult=await cloud.auth.getSession();
      if(sessionResult.error)throw sessionResult.error;
      const token=sessionResult.data.session?.access_token;
      if(!token)throw new Error('Không tìm thấy phiên đăng nhập hợp lệ. Hãy đăng xuất rồi đăng nhập lại.');
      const response=await fetch('/api/account/test-gold',{method:'POST',headers:{Authorization:'Bearer '+token}});
      const result=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(result.error||('Máy chủ trả về HTTP '+response.status+'.'));
      if(!result.game_state||!Number.isFinite(Number(result.game_state.gold)))throw new Error('Máy chủ phản hồi nhưng không trả về số dư vàng hợp lệ.');
      account={...result.game_state,username:account.username};
      save();
      if($('shopGold'))$('shopGold').textContent=money(account.gold);
      if(status)status.textContent=result.alreadyGranted
        ?'Gói 1.000 vàng đã được ghi nhận trước đó. Số dư hiện tại: '+money(account.gold)+'.'
        :'Đã cộng 1.000 vàng thành công. Số dư hiện tại: '+money(account.gold)+'.';
      if($('shopInventory'))renderShop();
      console.info('[TestGold] server confirmed', {added:result.added, gold:account.gold, alreadyGranted:result.alreadyGranted});
    }catch(error){
      console.error('Automatic test gold grant failed:',error);
      if(status)status.textContent='CHƯA NHẬN ĐƯỢC VÀNG: '+(error.message||'Lỗi không xác định');
    }finally{testGoldGrantInFlight=false;}
  }
  function enterShop(){shopContext='onboarding';renderShop();show('shopScreen');}
  function openHubShop(){
    grantTestGoldAutomatically();
    shopContext='hub';
    $('homeView')?.classList.add('hidden');
    $('mainMenuPanel')?.classList.add('hidden');
    $('mainMenuPanel')?.setAttribute('aria-hidden','true');
    $('mainMenuBackdrop')?.classList.add('hidden');
    document.body.classList.remove('menu-open');
    show('shopScreen');
    try{
      if(!account)throw new Error('Chưa tải dữ liệu tài khoản. Hãy đăng nhập lại rồi mở Shop.');
      renderShop();
      console.info('[Shop] opened for',account.username);
    }catch(error){
      console.error('[Shop] open failed:',error);
      const inventory=$('shopInventory');
      if(inventory)inventory.innerHTML='<p class="muted">Không tải được Shop: '+htmlSafe(error.message||'Lỗi không xác định')+'</p>';
      const gold=$('shopGold');if(gold)gold.textContent=money(Number(account?.gold)||0);
      const count=$('shopInventoryCount');if(count)count.textContent=(account?.inventory?.length||0)+'/3';
    }
  }
  function htmlSafe(value){return String(value??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));}
  function gearCardMarkup(item,area,place,selected=false){
    if(!item)return '<button type="button" class="character-gear-card empty '+(selected?'selected':'')+'" data-gear-area="equipped" data-gear-slot="'+place+'"><small>'+({head:'ĐẦU',body:'THÂN',legs:'CHÂN',hand:'TAY'}[place])+'</small><b>Ô trống</b></button>';
    const meta=typeMeta[item.type]||{name:'Trang bị'};
    const art=['helmet','armor','boots','weapon'].includes(item.type)?item.type:'armor';
    const rarity=['gray','blue','gold','red'].includes(item.tier)?item.tier:'gray';
    return '<button type="button" aria-label="Xem '+htmlSafe(meta.name)+'" title="'+htmlSafe(meta.name)+'" class="character-gear-card gear-icon-only rarity-'+rarity+' '+(selected?'selected':'')+'" data-gear-area="'+area+'" '+(area==='equipped'?'data-gear-slot="'+place+'"':'data-gear-index="'+place+'"')+'><div class="equipment-catalog-art rarity-'+rarity+'"><svg class="action-illustration equipment-illustration" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href="/assets/pixel-art.svg?v=gear-icons-03#'+art+'"></use></svg></div></button>';
  }
  function renderCharacterGearDetail(ref){
    const panel=$('characterGearDetail');if(!panel)return;
    const item=ref?(ref.area==='equipped'?account.equipped?.[ref.slot]:account.inventory?.[ref.index]):null;
    if(!item){panel.innerHTML='<p class="character-gear-detail-empty">Chọn một biểu tượng trang bị để xem mô tả.</p>';return;}
    const meta=typeMeta[item.type]||{name:'Trang bị'};
    panel.innerHTML='<div class="character-gear-detail-head"><b>'+htmlSafe(item.name)+'</b><span>'+meta.name+' · '+htmlSafe(item.tierName||'')+'</span></div><p class="character-gear-detail-main">'+htmlSafe(item.mainStat)+' +'+Number(item.mainValue||0)+'</p><div class="character-gear-detail-lines">'+(item.lines||[]).map(l=>'<div class="'+htmlSafe(l.kind)+'"><b>'+htmlSafe(l.name)+'</b><p>'+htmlSafe(l.desc)+'</p></div>').join('')+'</div>';
  }
  function renderCharacterScreen(){
    if(!account?.warrior)return;
    chosenRace=account.warrior.race||chosenRace||'human';
    const race=races[chosenRace]||races.human,s=stats(),eq=account.equipped||{},inv=account.inventory||[];
    $('characterArt').innerHTML='<svg viewBox="0 0 128 128" role="img" aria-label="'+htmlSafe(race.name)+'"><use href="/assets/pixel-art.svg?v=race-body-10#'+chosenRace+'"></use></svg>';
    $('characterWarriorName').textContent=account.warrior.name||'Chiến binh';$('characterRaceName').textContent=race.name;
    $('characterStats').innerHTML='<div><small>HP</small><b>'+s.hp+'</b></div><div><small>SPD</small><b>'+s.spd+'</b></div><div><small>ATK</small><b>'+s.atk+'</b></div>';
    $('characterSkillName').textContent=race.skill;$('characterSkillDesc').textContent=race.desc;
    if($('homeWarriorNameInput'))$('homeWarriorNameInput').value=account.warrior.name||'';
    $('characterGearSlots').innerHTML=['head','body','legs','hand'].map(slot=>gearCardMarkup(eq[slot],'equipped',slot,selectedGearPlacement?.area==='equipped'&&selectedGearPlacement.slot===slot)).join('');
    $('characterChestCount').textContent=inv.length+'/3';
    $('characterChest').innerHTML=inv.length?inv.map((item,index)=>gearCardMarkup(item,'inventory',index,selectedGearPlacement?.area==='inventory'&&selectedGearPlacement.index===index)).join(''):'<p class="character-chest-empty">Rương đồ đang trống.</p>';
    $('characterSwapHint').textContent=selectedGearPlacement?'Đã chọn một vị trí. Chọn vị trí thứ hai để hoán đổi.':'Chọn hai biểu tượng để hoán đổi trang bị.';
    renderCharacterGearDetail(selectedGearDetail);
    document.querySelectorAll('[data-gear-area]').forEach(el=>el.onclick=()=>selectGearPlacement(el));
  }
  function selectGearPlacement(el){
    const next=el.dataset.gearArea==='equipped'?{area:'equipped',slot:el.dataset.gearSlot}:{area:'inventory',index:Number(el.dataset.gearIndex)};
    selectedGearDetail=next;
    if(selectedGearPlacement&&selectedGearPlacement.area===next.area&&(next.area==='equipped'?selectedGearPlacement.slot===next.slot:selectedGearPlacement.index===next.index)){selectedGearPlacement=null;renderCharacterScreen();return;}
    if(!selectedGearPlacement){selectedGearPlacement=next;renderCharacterScreen();return;}
    const a=selectedGearPlacement,b=next,eq={...(account.equipped||{})},inv=[...(account.inventory||[])];
    const get=ref=>ref.area==='equipped'?eq[ref.slot]:inv[ref.index];
    const put=(ref,item)=>{if(ref.area==='equipped'){if(item)eq[ref.slot]=item;else delete eq[ref.slot];}else inv[ref.index]=item;};
    const itemA=get(a),itemB=get(b);
    const valid=(ref,item)=>!item||ref.area!=='equipped'||typeMeta[item.type]?.slot===ref.slot;
    if(!valid(a,itemB)||!valid(b,itemA)){$('characterSwapHint').textContent='Mỗi loại trang bị chỉ có thể nằm ở đúng ô của nó. Hãy chọn món cùng loại với ô đang chọn.';return;}
    put(a,itemB);put(b,itemA);account.equipped=eq;account.inventory=inv;selectedGearPlacement=null;selectedGearDetail=b;persist();renderCharacterScreen();
  }
  function openCharacterScreen(){selectedGearPlacement=null;selectedGearDetail=null;renderCharacterScreen();show('characterScreen');}
  const cardTypes=['ATK','ATK','ATK','ATK','ATK','DEF','DEF','DEF','SKILL','SKILL','LOCK','LOCK'];
  function drawHand(){const deck=[...cardTypes].sort(()=>Math.random()-.5);aiHand=deck.slice(0,6).map((type,i)=>({id:'C'+i,type}));aiSelected=[];renderAI();}
  function renderAI(){
    const s=stats();$('aiPlayerHp').textContent=aiState.playerHp+'/'+s.hp;$('aiEnemyHp').textContent=aiState.enemyHp+'/'+aiState.enemyMax;
    $('aiPlayerBar').style.width=Math.max(0,aiState.playerHp/s.hp*100)+'%';$('aiEnemyBar').style.width=Math.max(0,aiState.enemyHp/aiState.enemyMax*100)+'%';
    $('aiRoundLabel').textContent='Vòng '+aiRound;$('aiPlayerStats').textContent='HP '+s.hp+' · SPD '+s.spd+' · ATK '+s.atk;
    $('aiHand').innerHTML=aiHand.map(c=>'<button class="ai-card '+(aiSelected.includes(c.id)?'selected':'')+'" data-card="'+c.id+'"><b>'+c.type+'</b><small>'+({ATK:'Tấn công',DEF:'Phòng thủ',SKILL:'Kỹ năng',LOCK:'Khóa skill'}[c.type])+'</small></button>').join('');
    document.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{const id=b.dataset.card;if(aiSelected.includes(id))aiSelected=aiSelected.filter(x=>x!==id);else if(aiSelected.length<3)aiSelected.push(id);renderAI();});
    $('aiSlots').innerHTML=[0,1,2].map((n)=>'<div class="ai-slot"><small>VỊ TRÍ '+(n+1)+'</small><b>'+(aiSelected[n]?aiHand.find(x=>x.id===aiSelected[n]).type:'Chưa chọn')+'</b></div>').join('');
    $('aiResolveBtn').disabled=aiSelected.length!==3;
  }
  function resolveAI(){
    const s=stats(),playerCards=aiSelected.map(id=>aiHand.find(x=>x.id===id)),enemyCards=[...cardTypes].sort(()=>Math.random()-.5).slice(0,3);
    let playerAtkBonus=0,enemyAtkBonus=0,playerIgnore=false,enemyIgnore=false,playerLock=false,enemyLock=false,playerDef=false,enemyDef=false;
    const log=[];
    for(let i=0;i<3;i++){
      const p=playerCards[i].type,e=enemyCards[i];
      if(p==='LOCK')playerLock=true;if(e==='LOCK')enemyLock=true;
      if(p==='SKILL'&&!playerLock){if(chosenRace==='orc')playerAtkBonus=1;if(chosenRace==='elf')playerIgnore=true;if(chosenRace==='human')aiState.playerHp=Math.min(s.hp,aiState.playerHp+1);if(chosenRace==='dwarf')playerDef=true;if(chosenRace==='demon')enemyAtkBonus=-1;if(chosenRace==='dragon')enemyAtkBonus=-1;log.push('Bạn kích hoạt '+races[chosenRace].skill+'.');}
      if(e==='SKILL'&&!enemyLock){if(aiState.enemyRace==='orc')enemyAtkBonus=1;if(aiState.enemyRace==='elf')enemyIgnore=true;if(aiState.enemyRace==='human')aiState.enemyHp=Math.min(aiState.enemyMax,aiState.enemyHp+1);if(aiState.enemyRace==='dwarf')enemyDef=true;if(aiState.enemyRace==='demon')playerAtkBonus=-1;if(aiState.enemyRace==='dragon')playerAtkBonus=-1;log.push('AI kích hoạt kỹ năng chủng tộc.');}
      if(p==='DEF')playerDef=true;if(e==='DEF')enemyDef=true;
      if(p==='ATK'){let d=Math.max(0,s.atk+playerAtkBonus);if(enemyDef&&!playerIgnore)d=Math.floor(d/2);if(account.equipped?.body?.lines?.some(l=>l.code==='guard'))d=Math.max(0,d-1);aiState.enemyHp=Math.max(0,aiState.enemyHp-d);log.push('Bạn gây '+d+' sát thương.');}
      if(e==='ATK'){let d=Math.max(0,aiState.enemyAtk+enemyAtkBonus);if(playerDef&&!enemyIgnore)d=Math.floor(d/2);aiState.playerHp=Math.max(0,aiState.playerHp-d);log.push('AI gây '+d+' sát thương.');}
    }
    $('aiBattleLog').innerHTML=log.map(x=>'<p>'+x+'</p>').join('')||'<p>Hai bên thăm dò nhau, chưa gây sát thương.</p>';
    aiRound++;
    if(aiState.playerHp<=0||aiState.enemyHp<=0||aiRound>8){const win=aiState.enemyHp<=0&&aiState.playerHp>0;account.tutorialDone=true;account.tutorialResult=win?'win':'loss';persist();$('tutorialResultTitle').textContent=win?'Bạn đã thắng trận hướng dẫn!':'Trận hướng dẫn kết thúc';$('tutorialResultText').textContent=win?'Chiến binh của bạn đã đánh bại AI.':'Bạn đã hoàn thành trận làm quen. Có thể thử lại trang bị trước khi vào game chính.';$('refundOptionBtn').classList.toggle('hidden',account.refundUsed);show('tutorialResultScreen');return;}
    drawHand();
  }
  function startAI(){
    const s=stats(),enemyRace=random(Object.keys(races));
    aiRound=1;aiState={playerHp:s.hp,enemyMax:10,enemyHp:10,enemyAtk:1,enemyRace};
    $('aiEnemyRace').textContent=races[enemyRace].name+' · HP 10 / ATK 1';
    $('aiBattleLog').innerHTML='<p>Trận đấu bắt đầu. Chọn 3 lá hành động theo thứ tự từ trái sang phải.</p>';
    show('aiScreen');drawHand();
  }
  function finishOnboarding(){if($('homeWarriorNameInput'))$('homeWarriorNameInput').value=account?.warrior?.name||'Chiến binh';show('accountScreen');$('accountScreen').classList.add('hidden');$('rouletteScreen').classList.add('hidden');$('raceScreen').classList.add('hidden');$('goldGuideScreen').classList.add('hidden');$('shopScreen').classList.add('hidden');$('characterScreen').classList.add('hidden');$('aiScreen').classList.add('hidden');$('tutorialResultScreen').classList.add('hidden');$('homeView').classList.remove('hidden');if($('createName'))$('createName').value=account?.username||'Người chơi';if($('joinName'))$('joinName').value=account?.username||'';}
  function enterMain(){account.tutorialDone=true;persist();finishOnboarding();}
  function refundAndReshop(){
    if(account.refundUsed)return;account.gold=100;account.inventory=[];account.equipped={};account.purchases=[];account.refundUsed=true;account.tutorialDone=false;persist();enterShop();
  }
  if($('saveWarriorNameBtn'))$('saveWarriorNameBtn').onclick=()=>setWarriorName($('warriorNameInput').value);if($('saveHomeWarriorNameBtn'))$('saveHomeWarriorNameBtn').onclick=()=>setWarriorName($('homeWarriorNameInput').value);
  $('createAccountBtn').onclick=createAccount;$('loginBtn').onclick=login;$('accountContinueBtn').onclick=()=>show('rouletteScreen');$('spinBtn').onclick=spin;
  $('raceContinueBtn').onclick=()=>{setWarriorName($('warriorNameInput').value);showGoldGuide();};$('goldGuideContinueBtn').onclick=enterShop;
  $('copyCredentialsBtn').onclick=async()=>{const text='Tài khoản: '+account.username+'\nMật khẩu: '+account.password;try{await navigator.clipboard.writeText(text);$('copyCredentialsBtn').textContent='Đã sao chép';}catch{$('copyCredentialsBtn').textContent='Không thể sao chép';}};
  $('showLoginBtn').onclick=()=>{$('loginPanel').classList.toggle('hidden');$('credentialPanel').classList.add('hidden');$('accountContinueBtn').classList.add('hidden');};
  function renderAccountSettings(){
    $('accountCurrentUsername').textContent=account?.username||'Chưa đăng nhập';
    $('accountNewUsername').value='';
    $('accountNewPassword').value='';
    $('accountConfirmPassword').value='';
    $('accountSettingsStatus').textContent=account?'Mật khẩu cũ không thể xem lại; hãy đặt mật khẩu mới nếu đã quên.':'Hãy đăng nhập để quản lý tài khoản.';
  }
  $('menuAccountBtn').onclick=()=>{
    const panel=$('accountSettingsPanel'),opening=panel.classList.contains('hidden');
    $('equipmentCatalog').classList.add('hidden');$('raceCatalog').classList.add('hidden');
    panel.classList.toggle('hidden',!opening);
    $('menuAccountBtn').classList.toggle('active',opening);
    if(opening)renderAccountSettings();
  };
  $('accountChangeUsernameBtn').onclick=async()=>{
    const next=$('accountNewUsername').value.trim().replace(/\s+/g,'').toUpperCase(),status=$('accountSettingsStatus');
    if(!account||!cloud){status.textContent='Không tìm thấy phiên đăng nhập.';return;}
    if(!/^[A-Z0-9][A-Z0-9-]{3,19}$/.test(next)){status.textContent='Tên đăng nhập phải có 4–20 ký tự chữ/số hoặc dấu gạch ngang. Khoảng trắng sẽ tự động được bỏ.';return;}
    if(next===account.username){status.textContent='Tên đăng nhập mới trùng với tên hiện tại.';return;}
    $('accountChangeUsernameBtn').disabled=true;status.textContent='Đang làm mới phiên và cập nhật tên đăng nhập...';
    try{
      const refreshed=await cloud.auth.refreshSession();
      if(refreshed.error)throw new Error('Không thể làm mới phiên đăng nhập. Hãy đăng xuất rồi đăng nhập lại: '+refreshed.error.message);
      const token=refreshed.data.session?.access_token;
      if(!token)throw new Error('Không lấy được phiên đăng nhập mới. Hãy đăng xuất rồi đăng nhập lại.');
      const response=await fetch('/api/account/username',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({username:next})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Không thể đổi tên đăng nhập.');
      const old=account.username;account.username=result.username;if(old==='PLAYER-5UFDHF')account.testGoldEligibleV1=true;const all=read();delete all[old];localStorage.setItem(KEY,JSON.stringify(all));localStorage.setItem(SESSION,result.username);
      cloudUser=refreshed.data.session.user;persist();$('accountCurrentUsername').textContent=account.username;$('accountNewUsername').value='';
      status.textContent='Đã đổi tên đăng nhập thành '+account.username+'. Dùng tên mới cho lần đăng nhập tiếp theo.';
    }catch(e){status.textContent=e.message||'Không thể đổi tên đăng nhập.';}
    finally{$('accountChangeUsernameBtn').disabled=false;}
  };

  $('accountGrantTestGearBtn').onclick=async()=>{
    const status=$('accountSettingsStatus');
    if(!account||account.username!=='PLAYER-5UFDHF'||!cloud){status.textContent='Chỉ tài khoản PLAYER-5UFDHF đang đăng nhập mới nhận được bộ mũ này.';return;}
    $('accountGrantTestGearBtn').disabled=true;status.textContent='Đang cấp 3 mũ thử nghiệm...';
    try{
      const refreshed=await cloud.auth.refreshSession();if(refreshed.error)throw new Error('Không thể làm mới phiên đăng nhập. Hãy đăng xuất rồi đăng nhập lại: '+refreshed.error.message);
      const token=refreshed.data.session?.access_token;if(!token)throw new Error('Không lấy được phiên đăng nhập mới. Hãy đăng xuất rồi đăng nhập lại.');
      const response=await fetch('/api/account/test-gear',{method:'POST',headers:{Authorization:'Bearer '+token}});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Không thể cấp trang bị.');
      account={...result.game_state,username:account.username};persist();
      status.textContent='Đã thêm 3 mũ xám, xanh và vàng vào rương đồ. Mở Nhân vật để kiểm tra.';
    }catch(e){status.textContent=e.message||'Không thể cấp trang bị thử nghiệm.';}
    finally{$('accountGrantTestGearBtn').disabled=false;}
  };

  $('accountChangePasswordBtn').onclick=async()=>{
    const password=$('accountNewPassword').value,confirm=$('accountConfirmPassword').value,status=$('accountSettingsStatus');
    if(!account||!cloud){status.textContent='Không tìm thấy phiên đăng nhập.';return;}
    if(password.length<8){status.textContent='Mật khẩu mới phải có ít nhất 8 ký tự.';return;}
    if(password!==confirm){status.textContent='Hai mật khẩu không khớp.';return;}
    $('accountChangePasswordBtn').disabled=true;status.textContent='Đang đổi mật khẩu...';
    try{
      const {error}=await cloud.auth.updateUser({password});if(error)throw error;
      account.password=null;persist();$('accountNewPassword').value='';$('accountConfirmPassword').value='';
      status.textContent='Đổi mật khẩu thành công. Hãy dùng mật khẩu mới từ lần đăng nhập sau.';
    }catch(e){status.textContent=e.message||'Không thể đổi mật khẩu.';}
    finally{$('accountChangePasswordBtn').disabled=false;}
  };
  document.querySelectorAll('[data-buy-tier]').forEach(b=>b.onclick=()=>buy(b.dataset.buyTier));
  $('shopContinueBtn').onclick=()=>{if(shopContext==='hub'){finishOnboarding();return;}account.refundUsed?enterMain():startAI();};$('shopBackBtn').onclick=()=>{if(shopContext==='hub')finishOnboarding();};$('aiResolveBtn').onclick=resolveAI;
  $('combatOpenBtn').onclick=()=>{$('combatOptions').classList.toggle('hidden');$('combatOpenBtn').classList.toggle('active',!$('combatOptions').classList.contains('hidden'));};
  $('showCreateFormBtn').onclick=()=>{$('createRoomForm').classList.remove('hidden');$('joinRoomForm').classList.add('hidden');};
  $('showJoinFormBtn').onclick=()=>{$('joinRoomForm').classList.remove('hidden');$('createRoomForm').classList.add('hidden');};
  $('openShopBtn').onclick=openHubShop;$('openCharacterBtn').onclick=openCharacterScreen;$('characterBackBtn').onclick=finishOnboarding;$('characterShopBtn').onclick=openHubShop;$('enterMainBtn').onclick=enterMain;$('refundOptionBtn').onclick=refundAndReshop;$('skipRefundBtn').onclick=enterMain;
  async function restoreCloudSession(){
    if(!cloud){$('accountError').textContent='Không tải được hệ thống tài khoản. Kiểm tra kết nối.';show('accountScreen');return;}
    try{
      const {data,error}=await cloud.auth.getSession();if(error)throw error;
      if(data.session){
        cloudUser=data.session.user;
        const remote=await cloudLoad(cloudUser);
        if(remote){account=remote;localStorage.setItem(SESSION,account.username);enterAccount();return;}
      }
      const active=localStorage.getItem(SESSION),legacy=active&&read()[active];
      if(legacy){$('accountError').textContent='Tài khoản cũ đang lưu trên trình duyệt. Đăng nhập bằng mật khẩu để chuyển lên máy chủ.';}
      show('accountScreen');
    }catch(e){console.error(e);$('accountError').textContent='Không thể tải tài khoản: '+(e.message||'Lỗi kết nối');show('accountScreen');}
  }
  restoreCloudSession();
})();