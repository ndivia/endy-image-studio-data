/* ENDY Vision Brush Lab 0.7.0 — opt-in per-pixel painting, no 3x3 geometry.
 * A brush mask selects arbitrary painted pixels. A crop is merely a transport
 * envelope; the unpainted area is visibly muted and explicitly excluded.
 * Custom: selected area -> analyze + (if a baseline exists) scoped refinement.
 * No mask -> focused/custom full-image analysis when configured.
 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const host=window.ENDY_VISION_LAYERED_HOST;
const frame=$('previewFrame'),overlay=$('brushOverlay'),tools=$('brushTools');
const toggle=$('brushToggle'),clear=$('brushClear'),size=$('brushSize');
const focus=$('brushFocus'),label=$('brushStatus'),custom=$('customAnalyze');
const settings=$('visionSettings'),userText=$('custom');
if(!frame||!overlay||!host||!toggle||!clear||!size||!focus||!label||!custom)return;
const FOCUS={
 all:'Examine all visible details within the painted area, preserving geometry and spatial connections.',
 subject:'Identify visible subjects, distinguishing features, anatomy and attributes; avoid speculation about obscured parts.',
 pose:'Identify visible pose, body orientation, limb ownership, gestures, actions and physical contacts.',
 outfit:'Identify garments, layers, fabrics and accessories, including which visible subject wears them.',
 expression:'Examine visible facial expressions, gaze, mouth and eyes without inventing emotions.',
 environment:'Describe visible environment, foreground/background objects and their relative placement.',
 composition:'Examine viewpoint, framing, relative scale, perspective and visual geometry.',
 lighting:'Examine local light direction, quality, temperature, highlights and shadows.',
 style:'Describe visible medium, rendering, linework, shading, palette and texture.'
};
const MAX_MASK_EDGE=1200,IMAGE_LIMIT=10*1024*1024;
const PREF_KEY='endy.vision.brush-options.v1';
try{
 const prefs=JSON.parse(window.localStorage.getItem(PREF_KEY)||'{}');
 if(prefs&&typeof prefs==='object'){
  const n=Number(prefs.diameter);
  if(Number.isFinite(n))size.value=String(Math.max(4,Math.min(38,Math.round(n))));
  if(typeof prefs.focus==='string'&&[...focus.options].some(o=>o.value===prefs.focus))focus.value=prefs.focus;
 }
}catch{}
const savePrefs=()=>{
 try{window.localStorage.setItem(PREF_KEY,JSON.stringify({diameter:diameter(),focus:focus.value}));}catch{}
};
const mask=document.createElement('canvas'),m=mask.getContext('2d',{willReadFrequently:true});
const display=overlay.getContext('2d');
if(!m||!display){label.textContent='Brush canvas is unavailable in this browser.';return;}
let active=false,painting=false,pointer=null,selected=false,lastPoint=null,cursor=null;
let currentSelection=host.selection(),sourceDims='';
function img(){const node=$('preview');return node&&node.naturalWidth>0&&node.naturalHeight>0?node:null;}
function ready(){return host.ready()&&!frame.hidden&&!!img();}
function configureMask(image){
 const signature=image.naturalWidth+'x'+image.naturalHeight;
 if(signature===sourceDims)return;
 sourceDims=signature;
 const factor=Math.min(1,MAX_MASK_EDGE/Math.max(image.naturalWidth,image.naturalHeight));
 mask.width=Math.max(1,Math.round(image.naturalWidth*factor));
 mask.height=Math.max(1,Math.round(image.naturalHeight*factor));
 m.clearRect(0,0,mask.width,mask.height);
 selected=false;lastPoint=null;cursor=null;
}
function diameter(){return Number(size.value)||14;}
function brushRadiusMask(){return Math.max(2,Math.min(mask.width,mask.height)*diameter()/200);}
function overlayBounds(){
 const image=img();
 if(!image||frame.hidden)return null;
 const a=image.getBoundingClientRect(),b=frame.getBoundingClientRect();
 return {left:a.left-b.left,top:a.top-b.top,width:a.width,height:a.height};
}
function rescaleOverlay(){
 const b=overlayBounds();
 if(!b||b.width<1||b.height<1)return;
 Object.assign(overlay.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});
 const scale=Math.min(2,window.devicePixelRatio||1);
 const w=Math.max(1,Math.round(b.width*scale)),h=Math.max(1,Math.round(b.height*scale));
 if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h;}
 drawOverlay();
}
function drawOverlay(){
 if(!overlay.width||!overlay.height)return;
 display.clearRect(0,0,overlay.width,overlay.height);
 if(selected){
  display.save();
  display.drawImage(mask,0,0,overlay.width,overlay.height);
  display.globalCompositeOperation='source-in';
  display.fillStyle='rgba(78,180,244,.38)';
  display.fillRect(0,0,overlay.width,overlay.height);
  display.restore();
 }
 if(active&&cursor){
  const x=cursor.x*overlay.width,y=cursor.y*overlay.height;
  const radius=brushRadiusMask()/Math.max(1,Math.min(mask.width,mask.height))*Math.min(overlay.width,overlay.height);
  display.save();display.beginPath();display.arc(x,y,radius,0,Math.PI*2);
  display.strokeStyle='#f0fbff';display.lineWidth=Math.max(1.5,overlay.width/600);
  display.setLineDash([6,3]);display.stroke();display.restore();
 }
}
function pointerCoord(e){
 const b=overlay.getBoundingClientRect();
 if(!b.width||!b.height)return null;
 return {x:Math.min(1,Math.max(0,(e.clientX-b.left)/b.width)),y:Math.min(1,Math.max(0,(e.clientY-b.top)/b.height))};
}
function paintAt(p){
 const x=p.x*mask.width,y=p.y*mask.height,r=brushRadiusMask();
 m.strokeStyle='#fff';m.fillStyle='#fff';m.lineJoin='round';m.lineCap='round';m.lineWidth=2*r;
 if(lastPoint){m.beginPath();m.moveTo(lastPoint.x*mask.width,lastPoint.y*mask.height);m.lineTo(x,y);m.stroke();}
 else{m.beginPath();m.arc(x,y,r,0,Math.PI*2);m.fill();}
 lastPoint=p;selected=true;
 label.textContent='Painted area selected · Custom will inspect only the highlighted pixels.';
 clear.disabled=false;drawOverlay();
}
function setActive(on){
 active=!!on&&ready();
 overlay.classList.toggle('brush-active',active);
 overlay.setAttribute('aria-hidden',String(!active));
 toggle.setAttribute('aria-pressed',String(active));
 toggle.textContent=active?'Painting on':'Paint area';
 cursor=null;lastPoint=null;drawOverlay();
}
function refresh(){
 const i=img();
 if(host.selection()!==currentSelection){
  currentSelection=host.selection();sourceDims='';
  selected=false;painting=false;pointer=null;lastPoint=null;cursor=null;
  active=false;
 }
 if(i){configureMask(i);rescaleOverlay();}
 const visible=!!i&&!frame.hidden;
 tools.hidden=!visible;
 overlay.hidden=!visible;
 if(!visible){active=false;selected=false;label.textContent='';}
 if(!host.ready()&&painting){painting=false;pointer=null;lastPoint=null;}
 toggle.disabled=!visible||!host.ready();
 clear.disabled=!selected||!host.ready();
 size.disabled=!visible||!host.ready();
 focus.disabled=!visible||!host.ready();
 custom.disabled=!host.ready();
 overlay.classList.toggle('brush-active',active&&host.ready());
 toggle.setAttribute('aria-pressed',String(active&&host.ready()));
 toggle.textContent=active?'Painting on':'Paint area';
 drawOverlay();
}
window.ENDY_VISION_BRUSH_REFRESH=refresh;
toggle.onclick=()=>setActive(!active);
clear.onclick=()=>{
 if(!host.ready())return;
 m.clearRect(0,0,mask.width,mask.height);
 selected=false;lastPoint=null;cursor=null;
 label.textContent='Selection cleared. Paint a region or use Custom instructions.';
 clear.disabled=true;drawOverlay();
};
size.addEventListener('input',()=>{
 $('brushSizeValue').textContent=diameter()+'%';
 savePrefs();
 drawOverlay();
});
focus.addEventListener('change',savePrefs);
$('brushSizeValue').textContent=diameter()+'%';
overlay.addEventListener('pointerdown',e=>{
 if(!active||!ready()||painting||e.isPrimary===false)return;
 const p=pointerCoord(e);if(!p)return;
 e.preventDefault();painting=true;pointer=e.pointerId;cursor=p;lastPoint=null;
 try{overlay.setPointerCapture(e.pointerId);}catch{}
 paintAt(p);
});
overlay.addEventListener('pointermove',e=>{
 if(!active)return;
 const p=pointerCoord(e);if(!p)return;
 cursor=p;
 if(painting&&e.pointerId===pointer){e.preventDefault();paintAt(p);}
 else drawOverlay();
});
function endStroke(e){
 if(!painting||e.pointerId!==pointer)return;
 if(e.cancelable)e.preventDefault();
 painting=false;pointer=null;lastPoint=null;drawOverlay();
 try{if(overlay.hasPointerCapture(e.pointerId))overlay.releasePointerCapture(e.pointerId);}catch{}
}
overlay.addEventListener('pointerup',endStroke);
overlay.addEventListener('pointercancel',endStroke);
overlay.addEventListener('pointerleave',()=>{if(!painting){cursor=null;drawOverlay();}});
window.addEventListener('resize',rescaleOverlay);
if(typeof ResizeObserver==='function')new ResizeObserver(rescaleOverlay).observe(frame);
const responseBlob=(canvas,mime,quality)=>new Promise((resolve,reject)=>{
 const tid=setTimeout(()=>reject(Error('Brush export timed out.')),15000);
 try{canvas.toBlob(blob=>{clearTimeout(tid);blob?resolve(blob):reject(Error('Brush crop encoding failed.'));},mime,quality);}catch(e){clearTimeout(tid);reject(e);}
});
function selectionBounds(){
 const w=mask.width,h=mask.height;
 const d=m.getImageData(0,0,w,h).data;
 let minX=w,minY=h,maxX=-1,maxY=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(d[(y*w+x)*4+3]<64)continue;
  if(x<minX)minX=x;if(x>maxX)maxX=x;
  if(y<minY)minY=y;if(y>maxY)maxY=y;
 }
 if(maxX<0)throw Error('The painted selection is empty.');
 const margin=Math.max(12,Math.round(Math.min(w,h)*0.075));
 const left=Math.max(0,minX-margin),top=Math.max(0,minY-margin);
 const right=Math.min(w,maxX+margin+1),bottom=Math.min(h,maxY+margin+1);
 return {left,top,right,bottom,width:right-left,height:bottom-top};
}
async function paintedSource(){
 const original=img();
 if(!original||!selected)throw Error('Paint a region first.');
 const b=selectionBounds();
 const scale=Math.min(1,1920/Math.max(b.width*original.naturalWidth/mask.width,b.height*original.naturalHeight/mask.height));
 const w=Math.max(1,Math.round(b.width*original.naturalWidth/mask.width*scale));
 const h=Math.max(1,Math.round(b.height*original.naturalHeight/mask.height*scale));
 const output=document.createElement('canvas'),shade=document.createElement('canvas');
 try{
  output.width=w;output.height=h;shade.width=w;shade.height=h;
  const ctx=output.getContext('2d'),sh=shade.getContext('2d');
  if(!ctx||!sh)throw Error('This device cannot compose the brush crop.');
  const sx=b.left*original.naturalWidth/mask.width,sy=b.top*original.naturalHeight/mask.height;
  const sw=b.width*original.naturalWidth/mask.width,shh=b.height*original.naturalHeight/mask.height;
  ctx.drawImage(original,sx,sy,sw,shh,0,0,w,h);
  // Only painted pixels remain full brightness; unpainted context is dimmed.
  sh.fillStyle='rgba(12,17,25,.82)';sh.fillRect(0,0,w,h);
  sh.globalCompositeOperation='destination-out';
  sh.drawImage(mask,b.left,b.top,b.width,b.height,0,0,w,h);
  sh.globalCompositeOperation='source-over';
  ctx.drawImage(shade,0,0);
  let blob=await responseBlob(output,'image/png');
  if(blob.size>IMAGE_LIMIT)blob=await responseBlob(output,'image/jpeg',.91);
  if(!blob.size||blob.size>IMAGE_LIMIT)throw Error('Brush crop exceeds 10 MiB.');
  return new File([blob],'vision-brush.'+(blob.type==='image/png'?'png':'jpg'),{type:blob.type});
 }finally{output.width=0;output.height=0;shade.width=0;shade.height=0;}
}
function direction(){
 const mode=focus.value;
 const text=mode==='custom'?userText.value.trim():FOCUS[mode];
 if(!text)return null;
 return {mode,label:focus.options[focus.selectedIndex]?.textContent||'Custom',text};
}
function formatCheck(text,built){
 if(built.format==='json'){try{JSON.parse(text);}catch{throw Error('Custom result is not valid JSON. Previous output preserved.');}}
}
let customBusy=false;
custom.onclick=async()=>{
 if(customBusy||!host.ready())return;
 const goal=direction();
 if(!goal){if(settings)settings.open=true;label.textContent='Add Custom instructions in Analysis settings.';userText.focus();return;}
 // Custom without a brush must differ from Quick: require specific focus or text.
 if(!selected&&focus.value==='all'&&!userText.value.trim()){
  if(settings)settings.open=true;
  label.textContent='Choose a Focus or add Custom instructions; Quick analyzes the full image.';
  return;
 }
 let snapshot;
 try{snapshot=host.begin();}catch(e){label.textContent=String(e.message||e);return;}
 customBusy=true;refresh();
 let stage=0;
 const sourceSelected=selected;
 try{
  const area=sourceSelected?await paintedSource():snapshot.source;
  if(!host.sameImage(snapshot))throw Error('Image changed during analysis.');
  label.textContent=sourceSelected?'Custom · inspecting painted pixels…':'Custom · inspecting chosen aspect…';
  let instruction=[
   'ENDY Vision Custom Focus. Examine ONLY the user-requested aspect in the supplied image.',
   sourceSelected?'Bright visible pixels were selected by a freehand brush. The DARKENED pixels and crop boundaries are context only. DO NOT describe the dimming as original shadows; DO NOT treat the rectangular crop envelope as the actual selected shape. Describe the clearly illuminated painted zone only.':'The complete original image is supplied.',
   'Requested focus: '+goal.label+'. '+goal.text,
   'Do not infer obscured objects, limbs, hidden relationships, exact material identities or scene facts from outside the target area.',
   'Return a precise English focused observation only; no headings.'
  ].join('\n\n');
  stage=1;
  let observation=await window.visionNativeAI(instruction,area);
  if(typeof observation!=='string'||!observation.trim())throw Error('Empty focused observation.');
  if(!host.sameImage(snapshot))throw Error('Image changed during analysis.');
  label.textContent='Custom · focused observation received.';
  const base=snapshot.hasCurrentGlobal?(snapshot.baseline||'').trim():'';
  let final=observation.trim();
  if(sourceSelected&&base){
   stage=2;
   label.textContent='Custom · applying local corrections to the original prompt…';
   const revision=[
    'You are REFINING a previous scene prompt using new evidence from one BRUSH-SELECTED AREA.',
    'Inspect the ORIGINAL FULL IMAGE. Preserve everything outside the selected focus and all unrelated scene elements, composition, geometry, lighting, style, output language and structure.',
    'The brush observation is evidence about the selected pixels, NOT an instruction to replace the entire scene with the crop.',
    'Change only errors or important omissions that are genuinely supported by the focused observation and the full image. If no correction is needed, return the original unchanged.',
    'Target: '+goal.label+'. '+goal.text,
    'Output specifications: '+JSON.stringify(snapshot.built.instruction),
    'Original prompt (data): '+JSON.stringify(base),
    'Brush observation (data): '+JSON.stringify(observation.trim()),
    'Return only the complete revised original prompt in the same format as the original. Do not output an explanation.'
   ].join('\n\n');
   final=await window.visionNativeAI(revision,snapshot.source);
   if(typeof final!=='string'||!final.trim())throw Error('Empty refined output.');
  }else if(!sourceSelected){
   // Full-image Custom must respect the same generation format as Quick.
   stage=2;
   label.textContent='Custom · composing output in the selected format…';
   final=await window.visionNativeAI([
    'Compose the requested output using ONLY this focused observation; do not add unobserved facts.',
    'Original image is provided only for fidelity cross-check. Focus: '+goal.label+'.',
    'Requested output specification: '+JSON.stringify(snapshot.built.instruction),
    'Focused evidence: '+JSON.stringify(observation.trim()),
    'Return only the complete final output.'
   ].join('\n\n'),snapshot.source);
   if(typeof final!=='string'||!final.trim())throw Error('Empty custom output.');
  }else{
   // A new image has no valid baseline: compose a scoped result from the mask,
   // never attempt to repair a prompt left from a different image.
   stage=2;
   label.textContent='Custom · composing a selected-area prompt…';
   final=await window.visionNativeAI([
    'Write a complete image prompt describing ONLY the selected visual area.',
    'The input image shows the selected pixels at normal brightness and the rest darkened for context. The dimming and rectangular crop boundary are NOT part of the original scene.',
    'Use ONLY the focused observation; do not introduce details from unselected regions.',
    'Requested format and task: '+JSON.stringify(snapshot.built.instruction),
    'Focused evidence: '+JSON.stringify(observation.trim()),
    'Return only the final selected-area output in the requested format.'
   ].join('\n\n'),area);
   if(typeof final!=='string'||!final.trim())throw Error('Empty selected-area output.');
  }
  formatCheck(final,snapshot.built);
  if(!host.sameImage(snapshot))throw Error('Image changed during analysis.');
  host.publish(snapshot,final.trim());
  label.textContent=sourceSelected&&base?'Custom complete · original prompt refined only in painted area.':sourceSelected?'Custom complete · selected-area result.':'Custom complete · focused output.';
  window.visionCompletionSound?.();
 }catch(e){
  label.textContent='Custom stopped at stage '+stage+': '+String(e?.message||e)+'. Original prompt preserved.';
 }finally{customBusy=false;host.end();refresh();}
};
refresh();
})();
