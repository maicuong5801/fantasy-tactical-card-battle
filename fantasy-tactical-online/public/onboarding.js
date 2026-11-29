(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'ftcb_accounts_v1';
  const SESSION = 'ftcb_session_v1';
  const races = {
    human:{name:'Nhân tộc',icon:'♙',skill:'Ý chí sinh tồn',desc:'Khi HP hiện tại ≤ 50% HP tối đa, hồi 1 HP.',look:'Chiến binh cân bằng, dáng người linh hoạt và trang bị kiểu hiệp sĩ.'},
    elf:{name:'Tinh linh',icon:'🏹',skill:'Linh tiễn',desc:'Đòn ATK tiếp theo trong vòng bỏ qua DEF.',look:'Chiến binh thanh mảnh, phong thái nhanh nhẹn, gắn với cung và thiên nhiên.'},
    dwarf:{name:'Người lùn',icon:'🛡',skill:'Thạch phản',desc:'Lần đầu nhận sát thương ATK trong vòng, phản lại 1 sát thương.',look:'Chiến binh thấp, chắc nịch, dáng đứng vững như tảng đá.'},
    orc:{name:'Orc',icon:'⚔',skill:'Cuồng nộ',desc:'Đòn ATK tiếp theo trong vòng gây thêm 1 sát thương.',look:'Chiến binh cơ bắp, dáng vẻ dữ dằn và thiên về sức mạnh.'},
    demon:{name:'Ma tộc',icon:'☠',skill:'Ma ấn',desc:'Chọn 1 đối thủ: mọi ATK của mục tiêu trong vòng giảm 1 sát thương (tối thiểu 0).',look:'Chiến binh mang nét huyền bí, khí chất ma thuật và đáng ngờ.'},
    dragon:{name:'Long tộc',icon:'🐉',skill:'Long uy',desc:'Chọn 1 đối thủ: SPD của mục tiêu giảm 1 trong vòng hiện tại.',look:'Chiến binh mang đặc trưng long tộc, vẻ ngoài mạnh mẽ và uy nghi.'}
  };
  let account=null, chosenRace=null, spinning=false;
  const readAccounts=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
  const saveAccounts=x=>localStorage.setItem(KEY,JSON.stringify(x));
  const show=id=>{['accountScreen','rouletteScreen','raceScreen','goldGuideScreen'].forEach(x=>$(x).classList.toggle('hidden',x!==id));};
  const makeId=()=> 'WARRIOR-'+Math.random().toString(36).slice(2,7).toUpperCase();
  function displayAccount(a){
    $('accountNameDisplay').textContent=a.username;
    $('accountPasswordDisplay').textContent=a.password;
  }
  function createAccount(){
    const accounts=readAccounts();
    let username;
    do{username='PLAYER-'+Math.random().toString(36).slice(2,8).toUpperCase()}while(accounts[username]);
    const password=Array.from(crypto.getRandomValues(new Uint8Array(9)),x=>(x%36).toString(36)).join('').toUpperCase();
    account={username,password,createdAt:Date.now(),gold:100,warrior:null};
    accounts[username]=account;saveAccounts(accounts);localStorage.setItem(SESSION,username);
    displayAccount(account);$('credentialPanel').classList.remove('hidden');$('loginPanel').classList.add('hidden');
    $('accountContinueBtn').classList.remove('hidden');
  }
  function login(){
    const username=$('loginUsername').value.trim().toUpperCase(),password=$('loginPassword').value.trim();
    const found=readAccounts()[username];
    if(!found||found.password!==password){$('accountError').textContent='Tài khoản hoặc mật khẩu không chính xác.';return;}
    account=found;localStorage.setItem(SESSION,username);enterAccount();
  }
  function enterAccount(){
    $('accountError').textContent='';
    if(account.warrior){chosenRace=account.warrior.race;renderRace();show('raceScreen');$('raceContinueBtn').textContent='Tiếp tục';}
    else show('rouletteScreen');
  }
  function renderRace(){
    const r=races[chosenRace];if(!r)return;
    $('raceIcon').textContent=r.icon;$('raceName').textContent=r.name;$('raceLook').textContent=r.look;
    $('raceSkillName').textContent=r.skill;$('raceSkillDesc').textContent=r.desc;
    $('raceStats').innerHTML='<span><b>HP</b> 10</span><span><b>SPD</b> 2</span><span><b>ATK</b> 1</span>';
  }
  function spin(){
    if(spinning)return;spinning=true;
    $('spinBtn').disabled=true;$('wheelResult').textContent='Đang quay...';
    const keys=Object.keys(races), winner=keys[Math.floor(Math.random()*keys.length)];
    const wheel=$('raceWheel');let ticks=0;
    const timer=setInterval(()=>{
      const key=keys[ticks%keys.length];$('wheelIcon').textContent=races[key].icon;
      wheel.style.transform='rotate('+(ticks*57)+'deg)';ticks++;
      if(ticks>=24+keys.indexOf(winner)){
        clearInterval(timer);$('wheelIcon').textContent=races[winner].icon;chosenRace=winner;
        const warrior={id:makeId(),race:winner,hp:10,maxHp:10,spd:2,atk:1,wins:0,losses:0,reputation:10};
        account.warrior=warrior;const all=readAccounts();all[account.username]=account;saveAccounts(all);
        $('wheelResult').textContent='Đã nhận được '+races[winner].name+'!';
        setTimeout(()=>{renderRace();show('raceScreen');spinning=false;$('spinBtn').disabled=false;},550);
      }
    },95);
  }
  function showGoldGuide(){
    $('guideAccountName').textContent=account.username;
    $('guideGold').textContent=account.gold+' vàng';
    show('goldGuideScreen');
  }
  $('createAccountBtn').onclick=createAccount;
  $('loginBtn').onclick=login;
  $('accountContinueBtn').onclick=()=>show('rouletteScreen');
  $('spinBtn').onclick=spin;
  $('raceContinueBtn').onclick=showGoldGuide;
  $('goldGuideContinueBtn').onclick=()=>{localStorage.setItem('ftcb_onboarding_stage','shop');$('onboardingNotice').classList.remove('hidden');$('onboardingNotice').textContent='Tài khoản và chiến binh đã được tạo. Bước tiếp theo là xây dựng Shop và trận đấu hướng dẫn với AI.';show('goldGuideScreen');$('goldGuideContinueBtn').disabled=true;$('goldGuideContinueBtn').textContent='Đã hoàn tất bước tạo nhân vật';};
  $('copyCredentialsBtn').onclick=async()=>{const text='Tài khoản: '+account.username+'\nMật khẩu: '+account.password;try{await navigator.clipboard.writeText(text);$('copyCredentialsBtn').textContent='Đã sao chép';}catch{$('copyCredentialsBtn').textContent='Không thể sao chép';}};
  $('showLoginBtn').onclick=()=>{$('loginPanel').classList.toggle('hidden');$('credentialPanel').classList.add('hidden');$('accountContinueBtn').classList.add('hidden');};
  const active=localStorage.getItem(SESSION),saved=active&&readAccounts()[active];
  if(saved){account=saved;displayAccount(account);$('credentialPanel').classList.remove('hidden');$('accountContinueBtn').classList.add('hidden');enterAccount();}
  else show('accountScreen');
})();
