(()=>{'use strict';
let ctx=null,master=null,musicGain=null,sfxGain=null,battleTrack=null,enabled=true,musicOn=true,battleMode=false,started=false,timer=null,nextStep=0,step=0,musicVolume=1,sfxVolume=1,masterVolume=1;
const BPM=112,BEAT=60/BPM;
const melody=[0,7,12,7, 3,10,7,14, 12,7,3,10, 5,2,7,0, 0,7,15,12, 10,7,3,14, 12,10,7,3, 2,5,7,0];
const bass=[0,0,7,0, 5,5,12,5, 3,3,10,3, 7,7,14,7];
// Original composition "Pocket-sized Showdown": newly written melody, not a transcription of the reference track.
const battleMelody=[0,4,7,11, 9,7,4,2, 0,4,9,12, 11,9,7,4, 2,7,9,14, 12,9,7,5, 4,7,11,14, 12,11,7,2];
const battleBass=[0,0,5,0, 7,7,2,7, 5,5,9,5, 2,2,7,2];
function init(){if(!battleTrack){battleTrack=new Audio('https://raw.githubusercontent.com/maicuong5801/fantasy-tactical-card-battle/main/YTDown.com_YouTube_Media_ti0UEUnFwZg_%E9%80%9A%E5%A4%A9%E5%A4%A7%E9%81%93%E5%AE%BD%E5%8F%88%E9%98%94-D%E8%B0%83%E4%BC%B4%E5%A5%8F-instrumental-in-D_006_vbr.mp3');battleTrack.loop=true;battleTrack.preload='auto';}if(ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=new AC();master=ctx.createGain();musicGain=ctx.createGain();sfxGain=ctx.createGain();musicGain.gain.value=.28*musicVolume*(battleMode?0:1);sfxGain.gain.value=.72*sfxVolume;musicGain.connect(master);sfxGain.connect(master);master.gain.value=enabled?masterVolume:0;master.connect(ctx.destination);}
function tone(freq,time,duration,type='sine',volume=.1,attack=.02,release=.2,dest=sfxGain,detune=0){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,time);o.detune.value=detune;g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(volume,time+attack);g.gain.exponentialRampToValueAtTime(.0001,time+duration+release);o.connect(g);g.connect(dest);o.start(time);o.stop(time+duration+release+.03);return o;}
function noise(time,duration,volume,filterFreq=1400){const n=Math.floor(ctx.sampleRate*duration),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=b;f.type='lowpass';f.frequency.value=filterFreq;g.gain.setValueAtTime(volume,time);g.gain.exponentialRampToValueAtTime(.0001,time+duration);src.connect(f);f.connect(g);g.connect(sfxGain);src.start(time);}
function pluck(freq,time,volume=.045){tone(freq,time,.055,'square',volume,.002,.12,musicGain,-7);tone(freq*2,time+.008,.035,'triangle',volume*.48,.002,.1,musicGain,5);}
function hornTone(freq,time,duration,volume=.1){
 const mix=ctx.createGain(),filter=ctx.createBiquadFilter();
 filter.type='lowpass';filter.frequency.setValueAtTime(1900,time);filter.Q.value=.7;
 mix.gain.setValueAtTime(.0001,time);mix.gain.linearRampToValueAtTime(volume,time+.045);
 mix.gain.setValueAtTime(volume*.82,time+Math.max(.06,duration*.62));
 mix.gain.exponentialRampToValueAtTime(.0001,time+duration+.16);
 filter.connect(mix);mix.connect(musicGain);
 [0,-7].forEach((detune,i)=>{const o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(freq,time);o.detune.value=detune;o.connect(filter);o.start(time);o.stop(time+duration+.19);});
}
function startMusic(){if(!ctx||started)return;started=true;nextStep=ctx.currentTime+.12;step=0;timer=setInterval(scheduleMusic,70);}
function scheduleMusic(){if(!ctx||!musicOn||!started||battleMode)return;const look=ctx.currentTime+.22;while(nextStep<look){const s=step%32,beat=s%8,t=nextStep;if(battleMode){scheduleBattleStep(s,beat,t);nextStep+=((60/132)/2);step++;continue;}
 // A deliberately goofy fairground oom-pah: plucked "woodwind" melody over bouncy bass.
 if(beat===0||beat===4){const n=bass[s%16];const f=130.81*Math.pow(2,n/12);tone(f/2,t,.075,'triangle',.085,.004,.12,musicGain);tone(f/2,t+.035,.055,'square',.025,.002,.09,musicGain);tone(95,t+.015,.035,'sine',.045,.002,.08,musicGain);}
 if(beat===2||beat===6){const n=bass[(s+2)%16];tone(65.4*Math.pow(2,n/12),t,.06,'triangle',.065,.003,.1,musicGain);}
 // Little melody skips, with intentionally cheeky octave jumps and a tiny pause every fourth bar.
 const note=melody[s],oct=(s===7||s===23)?2:1,f=523.25*Math.pow(2,note/12)*oct;
 if(!(s===15||s===31)){pluck(f,t,(s%8===0)?.052:.037);if(s===6||s===22)tone(f*1.5,t+.025,.045,'sine',.018,.003,.08,musicGain);}
 if(s===7||s===23){tone(f*.72,t+.045,.045,'triangle',.025,.002,.13,musicGain);}
 // Soft hand-clap / toy-drum accents keep the pulse lively without masking battle SFX.
 if(beat===2||beat===6){tone(210,t,.025,'square',.018,.001,.045,musicGain);noise(t,.025,.009,1800);}
 nextStep+=BEAT/2;step++;
 }}
function scheduleBattleStep(s,beat,t){
 // Continuous 4-bar heroic brass charge: eighth-note calls overlap, with no mid-phrase rests.
 const fanfare=[0,7,12,16, 14,12,7,12, 0,7,12,19, 16,14,12,7,
                0,7,12,16, 19,16,14,12, 7,9,12,14, 16,14,7,0];
 const root=293.66, note=fanfare[s%32], frequency=root*Math.pow(2,note/12);
 const strong=(s%4===0), phrase=(s%8===0);
 // Every eighth-note slot has a brass attack; longer tails overlap to create an unbroken fanfare.
 hornTone(frequency,t,strong?.34:.29,strong?(phrase?.19:.16):.125);
 // A second, lower horn answers on alternating slots, filling the spaces between the lead calls.
 if(s%2===1)hornTone(root*.75*Math.pow(2,fanfare[(s+3)%32]/12),t,.27,.075);
 // Continuous low-brass ostinato: four firm pulses per bar, with no silent bars.
 if(s%2===0){
  const bassLine=[0,0,7,5, 0,0,5,7][Math.floor(s/2)%8];
  hornTone(73.42*Math.pow(2,bassLine/12),t,.30,strong?.14:.105);
 }
 // Marching low drum reinforces the forward drive without interrupting the brass.
 if(s%2===0)tone(48,t,.095,'sine',strong?.095:.07,.006,.12,musicGain);
}
function wake(){init();if(!ctx)return;const resumed=ctx.state==='suspended'?ctx.resume():Promise.resolve();resumed.then(()=>{if(ctx&&ctx.state==='running')startMusic();}).catch(()=>{});}
function play(type){if(!enabled)return;wake();if(!ctx)return;const t=ctx.currentTime+.005;
 if(type==='atk'){tone(420,t,.09,'sawtooth',.12,.005,.12);tone(155,t+.12,.12,'triangle',.2,.003,.16);noise(t+.1,.22,.18,2200);tone(72,t+.12,.15,'sine',.12,.002,.2);}
 else if(type==='def'){tone(620,t,.22,'triangle',.1,.008,.28);tone(930,t+.035,.25,'sine',.08,.005,.3);tone(1240,t+.07,.18,'sine',.035,.005,.25);noise(t,.16,.035,5200);}
 else if(type==='skill'){tone(220,t,.34,'sine',.12,.02,.35);[0,4,7,12].forEach((n,i)=>tone(330*Math.pow(2,n/12),t+i*.075,.24,'triangle',.075,.015,.3));tone(880,t+.3,.28,'sine',.05,.01,.35);}
 else if(type==='lock'){tone(110,t,.48,'sawtooth',.12,.015,.42);tone(82,t+.08,.55,'triangle',.13,.01,.48);noise(t+.18,.35,.13,900);tone(660,t+.24,.12,'square',.035,.003,.2);}
 else if(type==='punch'){noise(t,.055,.24,900);tone(105,t,.085,'sine',.24,.001,.12);tone(185,t+.012,.045,'triangle',.12,.001,.08);}
 else if(type==='clang'){tone(1480,t,.11,'square',.12,.001,.32);tone(2217,t+.006,.16,'sine',.1,.001,.42);tone(2960,t+.012,.12,'triangle',.075,.001,.36);tone(740,t+.018,.2,'sawtooth',.055,.001,.45);noise(t,.075,.045,7600);} else if(type==='blocked'){tone(260,t,.2,'triangle',.09,.01,.24);tone(180,t+.1,.28,'sine',.08,.01,.3);}
}
function setEnabled(v){enabled=!!v;if(!ctx)init();if(ctx){master.gain.setTargetAtTime(enabled?masterVolume:0,ctx.currentTime,.04);if(enabled){if(ctx)nextStep=ctx.currentTime+.12;wake();}}if(battleTrack){if(enabled&&battleMode){startBattleTrack();}else battleTrack.pause();}const b=document.getElementById('soundToggle');if(b){b.setAttribute('aria-pressed',String(enabled));b.textContent=enabled?'♫ Âm thanh: bật':'♪ Âm thanh: tắt';}}
function startBattleTrack(){if(!battleMode||!enabled||!musicOn||!battleTrack)return; battleTrack.volume=Math.max(0,Math.min(1,.28*musicVolume*masterVolume));const p=battleTrack.play();if(p&&typeof p.catch==='function')p.catch(()=>{});}
function unlockAudio(){if(!ctx)init();if(ctx&&ctx.state!=='running'){ctx.resume().then(()=>{if(ctx&&ctx.state==='running')startMusic();}).catch(()=>{});}else if(ctx){startMusic();}startBattleTrack();}
['pointerdown','touchstart','keydown'].forEach(eventName=>document.addEventListener(eventName,unlockAudio,{passive:true}));
function setVolume(channel,value){const v=Math.max(0,Math.min(channel==='master'?1.5:2,Number(value)||0));if(channel==='music')musicVolume=v;else if(channel==='sfx')sfxVolume=v;else if(channel==='master')masterVolume=v;if(!ctx)init();if(!ctx)return;if(channel==='music'){musicGain.gain.setTargetAtTime(.28*musicVolume*(battleMode?0:1),ctx.currentTime,.025);if(battleTrack)battleTrack.volume=Math.max(0,Math.min(1,.28*musicVolume*masterVolume));}else if(channel==='sfx')sfxGain.gain.setTargetAtTime(.72*sfxVolume,ctx.currentTime,.025);else{master.gain.setTargetAtTime(enabled?masterVolume:0,ctx.currentTime,.025);if(battleTrack)battleTrack.volume=Math.max(0,Math.min(1,.28*musicVolume*masterVolume));}}
function setBattleMode(v){const next=!!v;if(next===battleMode)return;battleMode=next;if(!ctx)init();if(ctx){musicGain.gain.setTargetAtTime(.28*musicVolume*(battleMode?0:1),ctx.currentTime,.015);if(started){nextStep=ctx.currentTime+.08;step=0;}}if(battleTrack){if(battleMode&&enabled){startBattleTrack();}else{battleTrack.pause();if(!battleMode){try{battleTrack.currentTime=0;}catch(e){}}}}}
window.GameAudio={play,setEnabled,setVolume,setBattleMode,getVolumes(){return {master:masterVolume,music:musicVolume,sfx:sfxVolume}},toggle(){setEnabled(!enabled)},isEnabled(){return enabled;}};
})();