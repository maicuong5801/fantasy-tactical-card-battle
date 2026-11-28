(()=>{'use strict';
let ctx=null,master=null,musicGain=null,sfxGain=null,enabled=true,musicOn=true,started=false,timer=null,nextStep=0,step=0;
const BPM=84,BEAT=60/BPM,scale=[0,3,7,10,12,10,7,3],roots=[110,98,123.47,92.5];
function init(){if(ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();master=ctx.createGain();musicGain=ctx.createGain();sfxGain=ctx.createGain();musicGain.gain.value=.22;sfxGain.gain.value=.72;musicGain.connect(master);sfxGain.connect(master);master.gain.value=enabled?1:0;master.connect(ctx.destination);}
function tone(freq,time,duration,type='sine',volume=.1,attack=.02,release=.2,dest=sfxGain,detune=0){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,time);o.detune.value=detune;g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(volume,time+attack);g.gain.exponentialRampToValueAtTime(.0001,time+duration+release);o.connect(g);g.connect(dest);o.start(time);o.stop(time+duration+release+.03);return o;}
function noise(time,duration,volume,filterFreq=1400){const n=Math.floor(ctx.sampleRate*duration),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=b;f.type='lowpass';f.frequency.value=filterFreq;g.gain.setValueAtTime(volume,time);g.gain.exponentialRampToValueAtTime(.0001,time+duration);src.connect(f);f.connect(g);g.connect(sfxGain);src.start(time);}
function startMusic(){if(!ctx||started)return;started=true;const now=ctx.currentTime;nextStep=now+.12;step=0;
 // warm, low fantasy drone under a restrained plucked motif
 [55,82.41,110,164.81].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();o.type=i===0?'sine':'triangle';o.frequency.value=f;lfo.frequency.value=.07+i*.025;lg.gain.value=1.8;o.detune.value=(i%2?4:-4);lfo.connect(lg);lg.connect(o.detune);g.gain.value=[.045,.022,.018,.009][i];o.connect(g);g.connect(musicGain);o.start();lfo.start();});
 timer=setInterval(scheduleMusic,100);
}
function scheduleMusic(){if(!ctx||!musicOn||!started)return;const look=ctx.currentTime+.25;while(nextStep<look){const s=step%32,bar=Math.floor(s/8),beat=s%8,root=roots[bar%4],t=nextStep;
 if(beat===0){[1,1.5,2].forEach((m,i)=>tone(root*m,t,3.45,'sine',[.035,.012,.008][i],.55,1.1,musicGain));tone(root*2,t,2.6,'triangle',.012,.4,1,musicGain,5);}
 if([0,2,4,6].includes(beat)){const semi=scale[beat];tone(root*Math.pow(2,semi/12)*2,t,.16,'triangle',.038,.006,.26,musicGain);tone(root*Math.pow(2,semi/12)*4,t+.025,.08,'sine',.012,.003,.18,musicGain);}
 if(beat===0||beat===4){tone(root/2,t,.11,'sine',.045,.004,.3,musicGain);}
 nextStep+=BEAT/2;step++;
 }}
function wake(){init();if(!ctx)return;ctx.resume();startMusic();}
function play(type){if(!enabled)return;wake();if(!ctx)return;const t=ctx.currentTime+.005;
 if(type==='atk'){tone(420,t,.09,'sawtooth',.12,.005,.12);tone(155,t+.12,.12,'triangle',.2,.003,.16);noise(t+.1,.22,.18,2200);tone(72,t+.12,.15,'sine',.12,.002,.2);}
 else if(type==='def'){tone(620,t,.22,'triangle',.1,.008,.28);tone(930,t+.035,.25,'sine',.08,.005,.3);tone(1240,t+.07,.18,'sine',.035,.005,.25);noise(t,.16,.035,5200);}
 else if(type==='skill'){tone(220,t,.34,'sine',.12,.02,.35);[0,4,7,12].forEach((n,i)=>tone(330*Math.pow(2,n/12),t+i*.075,.24,'triangle',.075,.015,.3));tone(880,t+.3,.28,'sine',.05,.01,.35);}
 else if(type==='lock'){tone(110,t,.48,'sawtooth',.12,.015,.42);tone(82,t+.08,.55,'triangle',.13,.01,.48);noise(t+.18,.35,.13,900);tone(660,t+.24,.12,'square',.035,.003,.2);}
 else if(type==='blocked'){tone(260,t,.2,'triangle',.09,.01,.24);tone(180,t+.1,.28,'sine',.08,.01,.3);}
}
function setEnabled(v){enabled=!!v;if(!ctx)init();if(ctx){master.gain.setTargetAtTime(enabled?1:0,ctx.currentTime,.04);if(enabled){if(ctx)nextStep=ctx.currentTime+.12;wake();}}const b=document.getElementById('soundToggle');if(b){b.setAttribute('aria-pressed',String(enabled));b.textContent=enabled?'♫ Âm thanh: bật':'♪ Âm thanh: tắt';}}
document.addEventListener('pointerdown',()=>{if(!ctx){wake();}},{once:true});
window.GameAudio={play,setEnabled,toggle(){setEnabled(!enabled)},isEnabled(){return enabled;}};
})();