(() => {
  const $ = id => document.getElementById(id);
  const KEY='ftcb_accounts_v1', SESSION='ftcb_session_v1';
  const cloud = window.supabase?.createClient && window.FTCB_SUPABASE_URL && window.FTCB_SUPABASE_KEY
    ? window.supabase.createClient(window.FTCB_SUPABASE_URL,window.FTCB_SUPABASE_KEY) : null;
  let cloudUser=null, saveQueue=Promise.resolve();
  const authEmail=username=>username.toLowerCase()+'@example.com';
  const safeState=a=>{const copy=JSON.parse(JSON.stringify(a));delete copy.password;return copy;};
  async function cloudSave(){
    if(!cloud||!cloudUser||!account)return true;
    const payload={user_id:cloudUser.id,username:account.username,game_state:safeState(account),updated_at:new Date().toISOString()};
    saveQueue=saveQueue.catch(()=>{}).then(async()=>{const {error}=await cloud.from('game_accounts').upsert(payload,{onConflict:'user_id'});if(error)throw error;});
    try{await saveQueue;return true;}catch(e){console.error('Cloud save failed:',e);if($('accountError'))$('accountError').textContent='Không thể đồng bộ dữ liệu lên máy chủ. Kiểm tra kết nối rồi thử lại.';return false;}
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
  function normalizeAccountGear(){
    if(!account||typeof account!=='object')return;
    account.gold=Number.isFinite(Number(account.gold))?Math.max(0,Number(account.gold)):100;
    account.inventory=Array.isArray(account.inventory)?account.inventory:[];
    account.equipped=account.equipped&&typeof account.equipped==='object'&&!Array.isArray(account.equipped)?account.equipped:{};
    const cleanItem=item=>{
      if(!item||typeof item!=='object'||!typeMeta[item.type])return null;
      const tier=tiers[item.tier]?item.tier:'gray';
      const lines=Array.isArray(item.lines)?item.lines.filter(Boolean).map(line=>({kind:line.kind==='debuff'?'debuff':'buff',name:String(line.name||'Thuộc tính'),desc:String(line.desc||''),code:String(line.code||''),value:Number.isFinite(Number(line.value))?Number(line.value):0})):[];
      return {...item,id:String(item.id||('GEAR-'+id())),tier,tierName:String(item.tierName||tiers[tier].label),price:Math.max(0,Number(item.price)||tiers[tier].price),mainValue:Number.isFinite(Number(item.mainValue))?Number(item.mainValue):0,mainStat:String(item.mainStat||typeMeta[item.type].stat),name:String(item.name||typeMeta[item.type].name),lines,sword:!!item.sword};
    };
    account.inventory=account.inventory.map(cleanItem).filter(Boolean);
    const normalized={};
    const dualActive=Object.values(account.equipped).some(item=>item?.lines?.some(line=>line.kind==='buff'&&line.code==='dual'));
    for(const [existingSlot,item] of Object.entries(account.equipped)){const clean=cleanItem(item);if(!clean)continue;
      const slot=existingSlot==='offhand'&&dualActive&&clean.type==='weapon'?'offhand':typeMeta[clean.type].slot;
      if(slot==='offhand'&&!dualActive){account.inventory.push(clean);continue;}
      if(!normalized[slot])normalized[slot]=clean;else if(slot==='hand'&&dualActive&&clean.type==='weapon'&&!normalized.offhand)normalized.offhand=clean;else account.inventory.push(clean);
    }
    account.equipped=normalized;
    account.purchases=Array.isArray(account.purchases)?account.purchases:[];
  }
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
  let account=null,chosenRace=null,spinning=false,selectedShopItem=null,aiHand=[],aiSelected=[],aiRound=1,aiState=null,shopContext='onboarding',selectedGearPlacement=null,selectedGearDetail=null,gearPreviewPlacement=null,shopPreviewItemId=null;
  // Keep Shop navigation reliable from both the home and character screens.
  document.addEventListener('click',event=>{
    const button=event.target.closest('#openShopBtn, #characterShopBtn');
    if(!button)return;
    selectedGearPlacement=null;gearPreviewPlacement=null;selectedGearDetail=null;shopPreviewItemId=null;
    event.preventDefault();
    event.stopImmediatePropagation();
    openHubShop();
  },true);

  document.addEventListener('click',event=>{
    const target=event.target;
    if(target.closest('[data-gear-area]'))return;
    if(selectedGearPlacement||gearPreviewPlacement){
      selectedGearPlacement=null;gearPreviewPlacement=null;
      if($('characterScreen')&&!$('characterScreen').classList.contains('hidden'))renderCharacterScreen();
    }
    if(shopPreviewItemId&&!target.closest('.shop-item')){
      shopPreviewItemId=null;
      if($('shopScreen')&&!$('shopScreen').classList.contains('hidden'))renderShop();
    }
  });
  const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
  const save=()=>{if(!account)return;const all=read();all[account.username]=account;localStorage.setItem(KEY,JSON.stringify(all));};
  const persist=()=>{normalizeAccountGear();save();if(cloudUser)cloudSave();};
  window.FTCB_MAIL_ACCESS_TOKEN=async()=>{if(!cloud)throw new Error('Chưa kết nối tài khoản.');const {data,error}=await cloud.auth.getSession();if(error)throw error;const token=data.session?.access_token;if(!token)throw new Error('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.');return token;};
  window.FTCB_APPLY_MAIL_STATE=state=>{if(!state||typeof state!=='object')throw new Error('Dữ liệu tài khoản trả về không hợp lệ.');account=state;account.username=cloudUser?.user_metadata?.username||account.username;normalizeAccountGear();save();if($('characterView')&&!$('characterView').classList.contains('hidden'))renderCharacterScreen();};
  const show=id=>{['accountScreen','rouletteScreen','raceScreen','goldGuideScreen','shopScreen','characterScreen','combatScreen','aiScreen','tutorialResultScreen','homeView','lobbyView','gameView'].forEach(x=>$(x)?.classList.toggle('hidden',x!==id));};
  const random=a=>a[Math.floor(Math.random()*a.length)];
  const id=()=>Math.random().toString(36).slice(2,10).toUpperCase();
  const money=n=>Number(n||0).toLocaleString('vi-VN')+' vàng';
  function displayAccount(a){$('accountNameDisplay').textContent=a.username;$('accountPasswordDisplay').textContent=a.password;}
  function setWarriorName(value){if(!account?.warrior)return;const name=String(value||'').trim().replace(/\s+/g,' ').slice(0,20)||'Chiến binh';account.warrior.name=name;window.FTCB_WARRIOR_NAME=name;persist();if($('warriorNameInput'))$('warriorNameInput').value=name;if($('homeWarriorNameInput'))$('homeWarriorNameInput').value=name;if($('warriorNameStatus'))$('warriorNameStatus').textContent='Đã lưu tên chiến binh: '+name;if($('homeWarriorNameStatus'))$('homeWarriorNameStatus').textContent='Đã lưu: '+name;if($('characterWarriorName'))$('characterWarriorName').textContent=name;}
  window.FTCB_SET_WARRIOR_NAME=setWarriorName;
  window.FTCB_GET_BATTLE_LOADOUT=()=>{
    if(!account?.warrior)return null;
    normalizeAccountGear();
    return JSON.parse(JSON.stringify({name:account.warrior.name||'Chiến binh',race:account.warrior.race||'human',equipped:account.equipped||{}}));
  };
  window.FTCB_PVE_INVENTORY_HAS_SPACE=(slots=1)=>{if(!account)return false;normalizeAccountGear();const required=Math.max(1,Math.floor(Number(slots)||1));return account.inventory.length+required<=10;};
  window.FTCB_GRANT_PVE_REWARD=async(rewardId,gold=0,item=null)=>{
    if(!account||!rewardId)throw new Error('Không tìm thấy tài khoản hoặc mã phần thưởng.');
    account.pveClaimedRewards=Array.isArray(account.pveClaimedRewards)?account.pveClaimedRewards:[];
    if(account.pveClaimedRewards.includes(String(rewardId)))return {alreadyGranted:true,gold:0,item:null};
    const amount=Math.max(0,Math.floor(Number(gold)||0));
    const incoming=item&&typeof item==='object'?JSON.parse(JSON.stringify(item)):null;
    const incomingItems=Array.isArray(incoming)?incoming:incoming?[incoming]:[];
    if(account.inventory.length+incomingItems.length>10)throw new Error('Kho đồ không đủ chỗ để nhận '+incomingItems.length+' trang bị. Hãy sắp xếp kho đồ trước khi nhận thưởng.');
    const previous={gold:account.gold,inventory:account.inventory.slice(),claimed:account.pveClaimedRewards.slice()};
    account.gold=Math.max(0,Number(account.gold)||0)+amount;
    if(incomingItems.length)account.inventory.push(...incomingItems);
    account.pveClaimedRewards.push(String(rewardId));
    if(account.pveClaimedRewards.length>300)account.pveClaimedRewards=account.pveClaimedRewards.slice(-300);
    save();
    if(cloud&&cloudUser){
      const synced=await cloudSave();
      if(!synced){account.gold=previous.gold;account.inventory=previous.inventory;account.pveClaimedRewards=previous.claimed;save();throw new Error('Chưa lưu được phần thưởng lên máy chủ. Hãy kiểm tra kết nối và bấm Nhận thưởng để thử lại.');}
    }
    if(!$('characterScreen')?.classList.contains('hidden'))renderCharacterScreen();
    if(!$('shopScreen')?.classList.contains('hidden'))renderShop();
    return {alreadyGranted:false,gold:amount,item:incoming,items:incomingItems};
  };
  window.FTCB_APPLY_BATTLE_TAX=matchId=>{
    if(!account||!matchId)return 0;
    account.battleTaxMatches=Array.isArray(account.battleTaxMatches)?account.battleTaxMatches:[];
    if(account.battleTaxMatches.includes(String(matchId)))return 0;
    account.gold=Math.max(0,Number(account.gold)||0);
    const paid=Math.min(10,account.gold);
    account.gold-=paid;account.battleTaxMatches.push(String(matchId));
    if(account.battleTaxMatches.length>100)account.battleTaxMatches=account.battleTaxMatches.slice(-100);
    persist();return paid;
  };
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
    const username=$('loginUsername').value.trim().toUpperCase(),password=$('loginPassword').value.trim();
    if(!username||!password){$('accountError').textContent='Nhập tài khoản và mật khẩu.';return;}
    if(!cloud){$('accountError').textContent='Chưa kết nối được máy chủ.';return;}
    $('loginBtn').disabled=true;$('accountError').textContent='Đang đăng nhập...';
    try{await cloudLogin(username,password);$('accountError').textContent='';}
    catch(e){console.error(e);$('accountError').textContent='Đăng nhập thất bại: '+(e.message||'Kiểm tra tài khoản và mật khẩu.');}
    finally{$('loginBtn').disabled=false;}
  }
  function enterAccount(){
    normalizeAccountGear();
    account.tutorialDone??=false;account.refundUsed??=false;if(account.warrior){account.warrior.name=String(account.warrior.name||'Chiến binh').slice(0,20);window.FTCB_WARRIOR_NAME=account.warrior.name;}persist();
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
    const entries=Object.entries(account.equipped||{}).filter(([,item])=>item&&typeof item==='object');
    const gear=entries.map(([,item])=>item);
    const dualActive=gear.some(item=>item.lines?.some(line=>line.kind==='buff'&&line.code==='dual'));
    const weaponDisabled=gear.some(item=>item.lines?.some(line=>line.code==='unarmed'));
    const hasEquippedSword=entries.some(([slot,item])=>item.type==='weapon'&&item.sword&&!weaponDisabled&&(slot!=='offhand'||dualActive));
    let hp=10,spd=2,atk=1;
    for(const [slot,item] of entries){
      if(item.type==='helmet'||item.type==='armor')hp+=Number(item.mainValue)||0;
      if(item.type==='boots')spd+=Number(item.mainValue)||0;
      if(item.type==='weapon'&&!weaponDisabled&&(slot!=='offhand'||dualActive))atk+=Number(item.mainValue)||0;
      for(const line of (Array.isArray(item.lines)?item.lines:[])){
        if(line.kind==='buff'&&line.code==='speed')spd+=2;
        if(line.kind==='buff'&&line.code==='health')hp+=5;
        if(line.kind==='buff'&&line.code==='sword'&&hasEquippedSword)atk+=1;
        if(line.kind==='buff'&&line.code==='unarmed')atk+=1;
        if(line.kind==='debuff'&&line.code==='limp')spd-=1;
        if(line.kind==='debuff'&&line.code==='confused')atk-=1;
        if(line.kind==='debuff'&&line.code==='gay'){hp-=1;atk-=1;spd+=1;}
        if(line.kind==='debuff'&&line.code==='overconfident'){hp+=4;spd-=1;atk-=1;}
        if(line.kind==='debuff'&&line.code==='unarmed')atk+=1;
      }
    }
    return {hp:Math.max(1,hp),spd:Math.max(0,spd),atk:Math.max(1,atk)};
  }
  function itemLine(kind,gearType){
    const source=kind==='buff'?buffs:debuffs;
    const pool=kind==='buff'&&gearType==='weapon'?source.filter(entry=>entry[2]!=='unarmed'):source;
    const entry=random(pool);
    return {kind,name:entry[0],desc:entry[1],code:entry[2],value:entry[3]};
  }
  function makeGear(tier){
    const type=random(gearTypes),t=tiers[tier],mainValue=(type==='weapon'||type==='helmet'||type==='armor')?t.main+1:Math.max(1,t.main);
    const guaranteed=tier==='gold'||tier==='red';
    let lines=[];
    if(guaranteed)lines.push(itemLine('buff',type));
    else lines.push(itemLine(random(['buff','debuff']),type));
    lines.push(itemLine(random(['buff','debuff']),type));
    if(lines[0].name===lines[1].name)lines[1]=itemLine('debuff',type);
    const name=random(gearNames[type]);return {id:id(),type,tier,tierName:t.label,price:t.price,mainValue,mainStat:typeMeta[type].stat,lines,name:name+' · '+t.label,sword:type==='weapon'&&name.includes('Kiếm')};
  }
  function shopGearArt(item){
    if(!item)return '';
    const art=['helmet','armor','boots','weapon'].includes(item.type)?item.type:'armor';
    const rarity=['gray','blue','gold','red'].includes(item.tier)?item.tier:'gray';
    return '<div class="character-gear-card gear-icon-only rarity-'+rarity+' shop-gear-frame"><div class="equipment-catalog-art rarity-'+rarity+'"><svg class="action-illustration equipment-illustration" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href="/assets/pixel-art.svg?v=gear-icons-03#'+art+'"></use></svg></div></div>';
  }
  function renderShop(){
    normalizeAccountGear();
    $('shopBackBtn')?.classList.toggle('hidden',shopContext!=='hub');
    $('shopGold').textContent=money(account.gold);
    const eq=account.equipped||{},inv=account.inventory||[];
    const equipmentPanel=$('shopEquipment');
    if(equipmentPanel)equipmentPanel.innerHTML=gearTypes.map(type=>{const slot=typeMeta[type].slot,item=eq[slot];return '<div class="shop-equip-slot"><small>'+typeMeta[type].name.toUpperCase()+'</small><div class="shop-equip-art">'+(item?shopGearArt(item):'')+'</div><b>'+(item?item.name:'Chưa trang bị')+'</b><span>'+(item?item.mainStat+' +'+item.mainValue:'Ô trống')+'</span></div>';}).join('');
    $('shopInventory').innerHTML=inv.length?inv.map(item=>{const lines=Array.isArray(item.lines)?item.lines:[];const preview=shopPreviewItemId===item.id;return '<article class="shop-item"><div class="shop-item-icon">'+shopGearArt(item)+'</div><div class="shop-item-info"><b>'+htmlSafe(item.name)+'</b><small>'+htmlSafe(item.mainStat)+' +'+Number(item.mainValue||0)+' · '+htmlSafe(item.tierName)+'</small><div class="item-lines">'+lines.map((l,n)=>'<span class="'+(l.kind==='debuff'?'debuff':'buff')+'" title="'+htmlSafe(l.desc)+'">'+htmlSafe(l.name)+'</span>'+(item.tier==='red'?'<button class="reroll-line" data-reroll="'+htmlSafe(item.id)+'" data-line="'+n+'" title="Đổi dòng này · 100 vàng">↻</button>':'')).join('')+'</div>'+(preview?'<div class="shop-item-preview-detail"><b>Mô tả trang bị</b><p>'+htmlSafe(item.mainStat)+' +'+Number(item.mainValue||0)+' · '+htmlSafe(item.tierName)+'</p>'+lines.map(l=>'<p><strong>'+htmlSafe(l.name)+'</strong> · '+htmlSafe(l.desc)+'</p>').join('')+'<small>Đang xem mô tả · Nhấn lần nữa vào “Xác nhận trang bị” để trang bị món này.</small></div>':'')+'</div><div class="shop-item-actions"><button data-equip="'+htmlSafe(item.id)+'" class="secondary">'+(preview?'Xác nhận trang bị':'Xem mô tả')+'</button><button data-sell="'+htmlSafe(item.id)+'" class="ghost">Bán '+money(Math.floor(item.price/2))+'</button></div></article>';}).join(''):'<p class="muted">Kho đang trống. Trang bị mới mua sẽ xuất hiện tại đây.</p>';
    document.querySelectorAll('[data-equip]').forEach(b=>b.onclick=()=>{const id=b.dataset.equip;if(shopPreviewItemId!==id){shopPreviewItemId=id;renderShop();return;}shopPreviewItemId=null;equipItem(id);});
    document.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>sellItem(b.dataset.sell));
    document.querySelectorAll('[data-reroll]').forEach(b=>b.onclick=()=>rerollLine(b.dataset.reroll,Number(b.dataset.line)));
    document.querySelectorAll('[data-buy-tier]').forEach(b=>b.disabled=account.gold<tiers[b.dataset.buyTier].price||inv.length>=10);
    $('shopInventoryCount').textContent=inv.length+'/10';$('shopContinueBtn').disabled=false;$('shopContinueBtn').textContent=shopContext==='hub'?'Quay lại menu':account.refundUsed?'Hoàn tất mua sắm, vào game chính →':'Vào đấu tập với bù nhìn →';
    const s=stats(),previewStats=$('shopPreviewStats');
    if(previewStats)previewStats.innerHTML='<span>HP <b>'+s.hp+'</b></span><span>SPD <b>'+s.spd+'</b></span><span>ATK <b>'+s.atk+'</b></span>';
  }
  function buy(tier){
    shopPreviewItemId=null;normalizeAccountGear();const t=tiers[tier];if(!t)return;if(account.gold<t.price){alert('Bạn không đủ vàng.');return;}
    if(account.inventory.length>=10){alert('Kho đã đầy. Hãy trang bị hoặc bán bớt ít nhất một món.');return;}
    const item=makeGear(tier);account.gold-=t.price;account.inventory.push(item);account.purchases.push(item.id);persist();renderShop();
  }
  function equipItem(itemId){
    shopPreviewItemId=null;normalizeAccountGear();const i=account.inventory.findIndex(x=>x.id===itemId);if(i<0)return;
    const item=account.inventory[i],slot=typeMeta[item.type]?.slot;if(!slot)return;const old=account.equipped[slot];
    account.inventory.splice(i,1);if(old)account.inventory.push(old);
    account.equipped[slot]=item;persist();renderShop();
  }
  function rerollLine(itemId,lineIndex){
    normalizeAccountGear();const item=account.inventory.find(x=>x.id===itemId);if(!item||item.tier!=='red'||!Number.isInteger(lineIndex)||!Array.isArray(item.lines)||!item.lines[lineIndex])return;
    if(account.gold<100){alert('Cần 100 vàng để đổi một dòng thuộc tính.');return;}
    account.gold-=100;item.lines[lineIndex]=itemLine(item.lines[lineIndex].kind);persist();renderShop();
  }
  function sellItem(itemId){
    normalizeAccountGear();shopPreviewItemId=null;const i=account.inventory.findIndex(x=>x.id===itemId);if(i<0)return;
    const [item]=account.inventory.splice(i,1);const refund=Math.floor(item.price/2);account.gold+=refund;persist();renderShop();
  }
  function enterShop(){shopContext='onboarding';renderShop();show('shopScreen');}
  function openHubShop(){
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
      if(inventory)inventory.innerHTML='<p class="muted">Không tải được Shop: '+htmlSafe(error.message||'Lỗi dữ liệu')+'</p>';
      const gold=$('shopGold');if(gold)gold.textContent=money(Number(account?.gold)||0);
      const count=$('shopInventoryCount');if(count)count.textContent=(account?.inventory?.length||0)+'/10';
    }
  }
  function openCombatScreen(){
    $('homeView')?.classList.add('hidden');
    $('mainMenuPanel')?.classList.add('hidden');
    $('mainMenuPanel')?.setAttribute('aria-hidden','true');
    $('mainMenuBackdrop')?.classList.add('hidden');
    document.body.classList.remove('menu-open');
    $('combatOptions')?.classList.remove('hidden');
    $('createRoomForm')?.classList.add('hidden');
    $('joinRoomForm')?.classList.add('hidden');
    show('combatScreen');
    // Reset the previous page's scroll offset so the first battle option is fully visible on mobile.
    window.scrollTo(0,0);
    requestAnimationFrame(()=>window.scrollTo(0,0));
  }
  function htmlSafe(value){return String(value??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[c]));}
  function gearCardMarkup(item,area,place,selected=false){
    if(!item)return '<button type="button" class="character-gear-card empty '+(selected?'selected':'')+'" data-gear-area="equipped" data-gear-slot="'+place+'"><small>'+({head:'ĐẦU',body:'THÂN',legs:'CHÂN',hand:'TAY',offhand:'TAY PHỤ'}[place])+'</small><b>Ô trống</b></button>';
    const meta=typeMeta[item.type]||{name:'Trang bị'};
    const art=['helmet','armor','boots','weapon'].includes(item.type)?item.type:'armor';
    const rarity=['gray','blue','gold','red'].includes(item.tier)?item.tier:'gray';
    return '<button type="button" aria-label="Xem '+htmlSafe(meta.name)+'" title="'+htmlSafe(meta.name)+'" class="character-gear-card gear-icon-only rarity-'+rarity+' '+(selected?'selected':'')+'" data-gear-area="'+area+'" '+(area==='equipped'?'data-gear-slot="'+place+'"':'data-gear-index="'+place+'"')+'><div class="equipment-catalog-art rarity-'+rarity+'"><svg class="action-illustration equipment-illustration" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><use href="/assets/pixel-art.svg?v=gear-icons-03#'+art+'"></use></svg></div></button>';
  }
  function renderCharacterGearDetail(ref){
    const panel=$('characterGearDetail');if(!panel)return;
    const item=ref?(ref.area==='equipped'?account.equipped?.[ref.slot]:account.inventory?.[ref.index]):null;
    if(!item){const slot=ref?.area==='equipped'?({head:'mũ',body:'giáp',legs:'giày',hand:'tay',offhand:'tay phụ'}[ref.slot]||'trang bị'):null;panel.innerHTML=slot?'<div class="character-gear-detail-head"><b>Ô '+htmlSafe(slot)+' đang trống</b><span>Vị trí trang bị</span></div><p class="character-gear-detail-empty">Chưa có món đồ nào được lắp ở vị trí này.</p>':'<p class="character-gear-detail-empty">Chọn một biểu tượng trang bị để xem mô tả.</p>';return;}
    const meta=typeMeta[item.type]||{name:'Trang bị'};
    panel.innerHTML='<div class="character-gear-detail-head"><b>'+htmlSafe(item.name)+'</b><span>'+meta.name+' · '+htmlSafe(item.tierName||'')+'</span></div><p class="character-gear-detail-main">'+htmlSafe(item.mainStat)+' +'+Number(item.mainValue||0)+'</p><div class="character-gear-detail-lines">'+(item.lines||[]).map(l=>'<div class="'+htmlSafe(l.kind)+'"><b>'+htmlSafe(l.name)+'</b><p>'+htmlSafe(l.desc)+'</p></div>').join('')+'</div>'+(ref.area==='equipped'?'<button type="button" class="secondary wide character-unequip-btn" data-unequip-slot="'+htmlSafe(ref.slot)+'">Tháo trang bị</button>':'');
  }
  function accountEquipmentOverlay(eq){const slots=[['head','helmet'],['body','armor'],['legs','boots']];const overlays=slots.map(([slot,shape])=>{if(!eq?.[slot])return '';return '<use class="avatar-equipment-overlay gear-'+shape+'" href="/assets/equipment-overlay.svg?v=gear-overlay-10#'+shape+'"></use>';}).join('');const hand=eq?.hand;const weapon=hand?'<use class="avatar-equipment-overlay gear-weapon" href="/assets/pixel-art.svg?v=race-body-11#weapon" x="17" y="63" width="48" height="48" transform="rotate(-53 25 105)"></use>':'';const offhand=eq?.offhand?'<use class="avatar-equipment-overlay gear-weapon" href="/assets/pixel-art.svg?v=race-body-11#weapon" x="85" y="72" width="48" height="48" transform="rotate(53 102 103)"></use>':'';return overlays+weapon+offhand;}
  function renderCharacterScreen(){
    if(!account?.warrior)return;normalizeAccountGear();
    chosenRace=account.warrior.race||chosenRace||'human';
    const race=races[chosenRace]||races.human,s=stats(),eq=account.equipped||{},inv=account.inventory||[];
    $('characterArt').innerHTML='<svg class="character-equipped-avatar" viewBox="0 0 128 128" role="img" aria-label="'+htmlSafe(race.name)+'"><use class="avatar-base-sprite" href="/assets/pixel-art.svg?v=race-body-10#'+chosenRace+'"></use>'+accountEquipmentOverlay(eq)+'</svg>';
    $('characterWarriorName').textContent=account.warrior.name||'Chiến binh';$('characterRaceName').textContent=race.name;
    $('characterStats').innerHTML='<div><small>HP</small><b>'+s.hp+'</b></div><div><small>SPD</small><b>'+s.spd+'</b></div><div><small>ATK</small><b>'+s.atk+'</b></div>';
    $('characterSkillName').textContent=race.skill;$('characterSkillDesc').textContent=race.desc;
    if($('homeWarriorNameInput'))$('homeWarriorNameInput').value=account.warrior.name||'';
    const dualActive=Object.values(eq).some(item=>item?.lines?.some(line=>line.kind==='buff'&&line.code==='dual'));const visibleSlots=['head','body','legs','hand',...(dualActive?['offhand']:[])];$('characterGearSlots').innerHTML=visibleSlots.map(slot=>gearCardMarkup(eq[slot],'equipped',slot,selectedGearPlacement?.area==='equipped'&&selectedGearPlacement.slot===slot)).join('');
    $('characterChestCount').textContent=inv.length+'/10';
    $('characterChest').innerHTML=inv.length?inv.map((item,index)=>gearCardMarkup(item,'inventory',index,selectedGearPlacement?.area==='inventory'&&selectedGearPlacement.index===index)).join(''):'<p class="character-chest-empty">Rương đồ đang trống.</p>';
    $('characterSwapHint').textContent=selectedGearPlacement?'Đã xác nhận vị trí thứ nhất. Chọn món thứ hai; mỗi món cần nhấn 2 lần.':gearPreviewPlacement?'Đang xem mô tả. Nhấn lại đúng món này để xác nhận chọn.':'Nhấn một món để xem mô tả; nhấn lần hai để xác nhận chọn. Sau đó chọn món thứ hai theo cách tương tự.';
    renderCharacterGearDetail(selectedGearDetail);
    document.querySelectorAll('[data-gear-area]').forEach(el=>el.onclick=()=>selectGearPlacement(el));
    document.querySelectorAll('[data-unequip-slot]').forEach(button=>button.onclick=()=>unequipCharacterItem(button.dataset.unequipSlot));
  }
  function unequipCharacterItem(slot){
    normalizeAccountGear();
    const item=account.equipped?.[slot];if(!item)return;
    const inventory=account.inventory||[];
    const anotherDualBuff=Object.entries(account.equipped||{}).some(([otherSlot,other])=>otherSlot!==slot&&other?.lines?.some(line=>line.kind==='buff'&&line.code==='dual'));
    const releaseOffhand=slot!=='offhand'&&!anotherDualBuff&&!!account.equipped?.offhand;
    const requiredSpace=1+(releaseOffhand?1:0);
    if(inventory.length+requiredSpace>10){
      $('characterSwapHint').textContent=releaseOffhand?'Kho cần ít nhất 2 ô trống để tháo món này và trả vũ khí phụ về rương.':'Rương đồ đã đầy (10/10). Hãy tạo chỗ trống trước khi tháo trang bị.';
      return;
    }
    delete account.equipped[slot];
    inventory.push(item);
    if(releaseOffhand){inventory.push(account.equipped.offhand);delete account.equipped.offhand;}
    account.inventory=inventory;
    selectedGearPlacement=null;gearPreviewPlacement=null;selectedGearDetail={area:'equipped',slot};
    persist();renderCharacterScreen();
    $('characterSwapHint').textContent=releaseOffhand?'Đã tháo trang bị. Vũ khí phụ cũng được chuyển về rương vì không còn hiệu ứng Song vũ khí.':'Đã tháo trang bị và chuyển món đồ về rương.';
  }
  function sameGearPlacement(a,b){return !!a&&!!b&&a.area===b.area&&(a.area==='equipped'?a.slot===b.slot:a.index===b.index);}
  function selectGearPlacement(el){
    const next=el.dataset.gearArea==='equipped'?{area:'equipped',slot:el.dataset.gearSlot}:{area:'inventory',index:Number(el.dataset.gearIndex)};
    selectedGearDetail=next;
    if(!sameGearPlacement(gearPreviewPlacement,next)){gearPreviewPlacement=next;renderCharacterScreen();return;}
    gearPreviewPlacement=null;
    if(!selectedGearPlacement){selectedGearPlacement=next;renderCharacterScreen();return;}
    if(sameGearPlacement(selectedGearPlacement,next)){selectedGearPlacement=null;renderCharacterScreen();return;}
    const a=selectedGearPlacement,b=next,eq={...(account.equipped||{})},inv=[...(account.inventory||[])];
    const get=ref=>ref.area==='equipped'?eq[ref.slot]:inv[ref.index];
    const put=(ref,item)=>{if(ref.area==='equipped'){if(item)eq[ref.slot]=item;else delete eq[ref.slot];}else inv[ref.index]=item;};
    const itemA=get(a),itemB=get(b);
    const dualActive=Object.values(eq).some(item=>item?.lines?.some(line=>line.kind==='buff'&&line.code==='dual'));
    const valid=(ref,item)=>!item||ref.area!=='equipped'||(ref.slot==='offhand'?dualActive&&item.type==='weapon':typeMeta[item.type]?.slot===ref.slot);
    if(!valid(a,itemB)||!valid(b,itemA)){$('characterSwapHint').textContent='Vị trí không phù hợp với loại trang bị này. Hãy chọn vị trí khác.';renderCharacterScreen();return;}
    put(a,itemB);put(b,itemA);
    if(eq.offhand&&(!dualActive||['head','body','legs'].every(slot=>eq[slot]))){$('characterSwapHint').textContent='Dùng hai vũ khí cần để trống ít nhất một ô mũ, giáp hoặc giày.';return;}
    account.equipped=eq;account.inventory=inv;selectedGearPlacement=null;gearPreviewPlacement=null;selectedGearDetail=b;persist();renderCharacterScreen();
  }
  function openCharacterScreen(){selectedGearPlacement=null;selectedGearDetail=null;gearPreviewPlacement=null;renderCharacterScreen();show('characterScreen');}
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
  function finishOnboarding(){if($('homeWarriorNameInput'))$('homeWarriorNameInput').value=account?.warrior?.name||'Chiến binh';show('homeView');if($('createName'))$('createName').value=account?.username||'Người chơi';if($('joinName'))$('joinName').value=account?.username||'';}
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
  $('menuLogoutBtn').onclick=async()=>{
    const button=$('menuLogoutBtn');
    button.disabled=true;
    try{
      if(cloud){
        const {error}=await cloud.auth.signOut();
        if(error)throw error;
      }
      localStorage.removeItem(SESSION);
      account=null;
      cloudUser=null;
      $('mainMenuPanel').classList.add('hidden');
      $('mainMenuPanel').setAttribute('aria-hidden','true');
      $('mainMenuBackdrop').classList.add('hidden');
      $('mainMenuBtn')?.classList.remove('active');
      $('mainMenuBtn')?.setAttribute('aria-expanded','false');
      document.body.classList.remove('menu-open');
      show('accountScreen');
      $('credentialPanel').classList.add('hidden');
      $('loginPanel').classList.add('hidden');
      $('accountContinueBtn').classList.add('hidden');
      $('accountError').textContent='';
      $('loginUsername').value='';
      $('loginPassword').value='';
    }catch(e){
      $('accountSettingsStatus').textContent='Không thể đăng xuất: '+(e.message||'Lỗi kết nối.');
    }finally{
      button.disabled=false;
    }
  };
  $('menuAccountBtn').onclick=()=>{
    const panel=$('accountSettingsPanel'),opening=panel.classList.contains('hidden');
    $('equipmentCatalog').classList.add('hidden');$('raceCatalog').classList.add('hidden');
    panel.classList.toggle('hidden',!opening);
    $('menuAccountBtn').classList.toggle('active',opening);
    if(opening)renderAccountSettings();
  };
  $('accountChangeUsernameBtn').onclick=async()=>{
    const next=$('accountNewUsername').value.trim().toUpperCase(),status=$('accountSettingsStatus');
    if(!account||!cloud){status.textContent='Không tìm thấy phiên đăng nhập.';return;}
    if(!/^PLAYER-[A-Z0-9]{4,12}$/.test(next)){status.textContent='Tên đăng nhập phải có dạng PLAYER-XXXXXX (4–12 ký tự chữ/số phía sau).';return;}
    if(next===account.username){status.textContent='Tên đăng nhập mới trùng với tên hiện tại.';return;}
    $('accountChangeUsernameBtn').disabled=true;status.textContent='Đang làm mới phiên và cập nhật tên đăng nhập...';
    try{
      const refreshed=await cloud.auth.refreshSession();
      if(refreshed.error)throw new Error('Không thể làm mới phiên đăng nhập. Hãy đăng xuất rồi đăng nhập lại: '+refreshed.error.message);
      const token=refreshed.data.session?.access_token;
      if(!token)throw new Error('Không lấy được phiên đăng nhập mới. Hãy đăng xuất rồi đăng nhập lại.');
      const response=await fetch('/api/account/username',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({username:next})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Không thể đổi tên đăng nhập.');
      const old=account.username;account.username=result.username;delete read()[old];localStorage.setItem(SESSION,result.username);
      cloudUser=refreshed.data.session.user;persist();$('accountCurrentUsername').textContent=account.username;$('accountNewUsername').value='';
      status.textContent='Đã đổi tên đăng nhập thành '+account.username+'. Dùng tên mới cho lần đăng nhập tiếp theo.';
    }catch(e){status.textContent=e.message||'Không thể đổi tên đăng nhập.';}
    finally{$('accountChangeUsernameBtn').disabled=false;}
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
  $('shopContinueBtn').onclick=async()=>{if(shopContext==='hub'){finishOnboarding();return;}if(account.refundUsed){enterMain();return;}if(typeof window.FTCB_START_PRACTICE!=='function'){$('accountError').textContent='Chế độ đấu tập chưa khởi tạo. Hãy tải lại trang rồi thử lại.';return;}const started=await window.FTCB_START_PRACTICE();if(started){account.tutorialDone=true;persist();}};$('shopBackBtn').onclick=()=>{if(shopContext==='hub')finishOnboarding();};$('aiResolveBtn').onclick=resolveAI;
  $('combatOpenBtn').onclick=openCombatScreen;$('combatBackBtn').onclick=finishOnboarding;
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