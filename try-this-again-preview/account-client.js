// Account state shared between character and adventure pages; cloud is source on login.
window.TTAAccount=(()=>{
 const API='https://try-this-again-account-api.onrender.com',key='tta.account.session.v1',loadKey='tta.character.loadout.v1',invKey='tta.adventure.inventory.v1';let session=null,profile=null,revision=0,dirty=false,busy=null,timer=null,blocked=false;
 function stored(){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
 async function call(path,body={},token=session?.token){const res=await fetch(API+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const v=await res.json();if(!res.ok)throw Object.assign(Error(v.error||'Máy chủ chưa sẵn sàng.'),{status:res.status});return v}
 function clearGame(){for(const k of [loadKey,invKey])localStorage.removeItem(k);for(const k of [loadKey,'tta.adventure.room'])sessionStorage.removeItem(k)}
 function hydrate(v,token,clear){if(clear)clearGame();session={id:v.id,username:v.username,token};localStorage.setItem(key,JSON.stringify(session));profile=v.profile;revision=v.revision;dirty=false;blocked=false;if(profile){localStorage.setItem(loadKey,JSON.stringify(profile.build));sessionStorage.setItem(loadKey,JSON.stringify(profile.build));localStorage.setItem(invKey,JSON.stringify(profile.inventory))}else clearGame();return profile}
 async function restore(){const s=stored();if(!s?.token)return null;try{const v=await call('/me',{},s.token);return hydrate(v,s.token,false)}catch(e){if(e.status===401){localStorage.removeItem(key);clearGame();return null}throw e}}
 async function login(mode,username,password){const v=await call(mode==='register'?'/register':'/login',{username,password},null);hydrate(v,v.token,true);return profile}
 function notice(t){let el=document.getElementById('tta-save-status');if(!el){el=document.createElement('div');el.id='tta-save-status';el.style.cssText='position:fixed;bottom:12px;right:12px;z-index:10000;background:#30251c;color:#f2d5a2;padding:10px;border:1px solid #a37a4b;max-width:320px';document.body.append(el)}el.textContent=t}
 function schedule(){if(!session||!profile||blocked)return;dirty=true;clearTimeout(timer);timer=setTimeout(()=>flush().catch(e=>notice(e.message)),350)}
 async function flush(){clearTimeout(timer);if(blocked)throw Error('Dữ liệu đã thay đổi trên thiết bị khác. Hãy tải lại trang.');if(busy){await busy;return dirty?flush():undefined}if(!dirty||!profile)return;dirty=false;const snapshot=JSON.parse(JSON.stringify(profile));busy=call('/save',{profile:snapshot,revision}).then(v=>{revision=v.revision;document.getElementById('tta-save-status')?.remove()}).catch(e=>{dirty=true;if(e.status===409||e.status===401)blocked=true;throw e}).finally(()=>busy=null);await busy;if(dirty)await flush()}
 function updateBuild(build){if(!profile)return;profile.build=build;schedule()}
 function updateInventory(v){if(!profile)return;profile.inventory=v;schedule()}
 async function create(name,build,inventory){profile={name,build,inventory};dirty=true;try{await flush();localStorage.setItem(loadKey,JSON.stringify(build));sessionStorage.setItem(loadKey,JSON.stringify(build));localStorage.setItem(invKey,JSON.stringify(inventory));return profile}catch(e){profile=null;dirty=false;throw e}}
 async function logout(){await flush();await call('/logout');localStorage.removeItem(key);clearGame();location.href='./index.html'}
 return {restore,login,create,flush,logout,updateBuild,updateInventory,get session(){return session},get profile(){return profile},notice};
})();
