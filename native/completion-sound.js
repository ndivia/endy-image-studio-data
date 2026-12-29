/* ENDY Vision completion chime 0.1
 * Short browser-generated Web Audio sound, no downloaded assets or APIs.
 * Enabled by default; user can mute and preview. Can be blocked on Android
 * when the browser suspends audio in a background tab.
 */
(function(){
'use strict';
const enabled=document.getElementById('visionSoundEnabled');
const test=document.getElementById('visionSoundPreview');
const info=document.getElementById('visionSoundStatus');
if(!enabled||!test||!info)return;
const KEY='endy.vision.completion-sound.v1';
let context=null;
try{
 const setting=window.localStorage.getItem(KEY);
 if(setting==='off')enabled.checked=false;
 if(setting==='on')enabled.checked=true;
}catch{}
function contextReady(){
 if(context&&context.state!=='closed')return context;
 const Ctor=window.AudioContext||window.webkitAudioContext;
 if(!Ctor)return null;
 try{context=new Ctor();return context;}catch{return null;}
}
function warmUp(){
 const ctx=contextReady();
 if(!ctx)return;
 try{const result=ctx.resume();if(result&&typeof result.catch==='function')result.catch(()=>{});}catch{}
}
function chime(ctx){
 if(ctx.state!=='running')return false;
 try{
  const time=ctx.currentTime+0.015;
  // Two soft tones, under half a second in total.
  for(const [offset,freq,volume,duration] of [[0,523.25,0.07,0.17],[0.12,659.25,0.06,0.22]]){
   const oscillator=ctx.createOscillator(),gain=ctx.createGain(),begin=time+offset;
   oscillator.type='sine';oscillator.frequency.setValueAtTime(freq,begin);
   gain.gain.setValueAtTime(0.0001,begin);
   gain.gain.exponentialRampToValueAtTime(volume,begin+0.02);
   gain.gain.exponentialRampToValueAtTime(0.0001,begin+duration);
   oscillator.connect(gain);gain.connect(ctx.destination);
   oscillator.start(begin);oscillator.stop(begin+duration+0.012);
   oscillator.onended=()=>{try{oscillator.disconnect();gain.disconnect();}catch{}};
  }
  return true;
 }catch{return false;}
}
function notify(){
 if(!enabled.checked)return false;
 const ctx=contextReady();
 if(!ctx)return false;
 if(ctx.state==='running')return chime(ctx);
 // The user's initial Analyze tap warmed up audio. A browser may nevertheless
 // suspend it in a background tab; never block analysis or claim sound played.
 const requested=Date.now();
 try{
  const resumed=ctx.resume();
  if(resumed&&typeof resumed.then==='function'){
   resumed.then(()=>{if(enabled.checked&&Date.now()-requested<1800)chime(ctx);}).catch(()=>{});
  }
 }catch{}
 return false;
}
window.visionCompletionSound=notify;
// A capture-phase click runs before async analysis starts, within a user gesture.
// Covers touch, mouse and keyboard click activation. No sound is played yet.
const analysisButtons=new Set(['analyze','analyzeSelection','refineGlobal','conductorRun','brushReadFocus','brushApply']);
document.addEventListener('click',event=>{
 if(!enabled.checked)return;
 let node=event.target;
 while(node&&node!==document){
  if(analysisButtons.has(node.id)){warmUp();break;}
  node=node.parentNode;
 }
},true);
enabled.addEventListener('change',()=>{
 try{window.localStorage.setItem(KEY,enabled.checked?'on':'off');}catch{}
 info.textContent=enabled.checked?'Completion sound enabled.':'Completion sound muted.';
 if(enabled.checked)warmUp();
});
test.addEventListener('click',async()=>{
 const ctx=contextReady();
 if(!ctx){info.textContent='Audio not supported by this browser.';return;}
 try{
  if(ctx.state!=='running')await ctx.resume();
  const played=chime(ctx);
  info.textContent=played?'Sound preview played.':'Audio blocked by the browser. Try tapping again.';
 }catch{info.textContent='Audio blocked by the browser. Try tapping again.';}
});
})();