/* ENDY Vision Painting + Focus 0.7.1.
 * Painting toggles pointer input; Focus observes only the painted region;
 * user reviews/edits a separate local result; Apply explicitly integrates.
 * No call may silently rewrite a global prompt before Apply.
 */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const host=window.ENDY_VISION_LAYERED_HOST;
const frame=$('previewFrame'),overlay=$('brushOverlay'),tools=$('brushTools');
const toggle=$('customAnalyze'),clear=$('brushClear'),size=$('brushSize');
const focus=$('brushFocus'),label=$('brushStatus'),readButton=$('brushReadFocus');
const applyButton=$('brushApply'),focusedResult=$('focusedAreaResult'),focusedPanel=$('focusedResultPanel');
const settings=$('visionSettings'),userText=$('custom');
if(!frame||!overlay||!host||!toggle||!clear||!size||!focus||!label||!readButton||!applyButton||!focusedResult||!focusedPanel)return;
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
let currentSelection=host.selection(),sourceDims='',reading=null,working=false;
function clearFocusedReading(){
 reading=null;focusedResult.value='';focusedPanel.hidden=true;applyButton.disabled=true;
}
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
 selected=false;lastPoint=null;cursor=null;clearFocusedReading();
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
 if(reading)clearFocusedReading();
 const x=p.x*mask.width,y=p.y*mask.height,r=brushRadiusMask();
 m.strokeStyle='#fff';m.fillStyle='#fff';m.lineJoin='round';m.lineCap='round';m.lineWidth=2*r;
 if(lastPoint){m.beginPath();m.moveTo(lastPoint.x*mask.width,lastPoint.y*mask.height);m.lineTo(x,y);m.stroke();}
 else{m.beginPath();m.arc(x,y,r,0,Math.PI*2);m.fill();}
 lastPoint=p;selected=true;
 label.textContent='Area selected. Press Focus to inspect it before applying any changes.';
 clear.disabled=false;readButton.disabled=!host.ready();drawOverlay();
}
function setActive(on){
 active=!!on&&ready();
 overlay.classList.toggle('brush-active',active);
 overlay.setAttribute('aria-hidden',String(!active));
 toggle.setAttribute('aria-pressed',String(active));
 toggle.textContent='Painting';
 cursor=null;lastPoint=null;drawOverlay();
}
function refresh(){
 const i=img();
 if(host.selection()!==currentSelection){
  currentSelection=host.selection();sourceDims='';
  selected=false;painting=false;pointer=null;lastPoint=null;cursor=null;
  active=false;clearFocusedReading();
 }
 if(i){configureMask(i);rescaleOverlay();}
 const visible=!!i&&!frame.hidden;
 // Keep the brush toolbar visible, even when its controls are disabled.
 overlay.hidden=!visible;
 if(!visible){active=false;selected=false;label.textContent='';clearFocusedReading();}
 if(!host.ready()&&painting){painting=false;pointer=null;lastPoint=null;}
 toggle.disabled=!visible||!host.ready();
 clear.disabled=!selected||!host.ready();
 size.disabled=!visible||!host.ready();
 focus.disabled=!visible||!host.ready();
 readButton.disabled=!selected||!host.ready()||working;
 applyButton.disabled=!reading||!focusedResult.value.trim()||!!reading.applied||!host.ready()||working;
 overlay.classList.toggle('brush-active',active&&host.ready());
 toggle.setAttribute('aria-pressed',String(active&&host.ready()));
 toggle.textContent='Painting';
 drawOverlay();
}
window.ENDY_VISION_BRUSH_REFRESH=refresh;
toggle.onclick=()=>setActive(!active);
clear.onclick=()=>{
 if(!host.ready())return;
 m.clearRect(0,0,mask.width,mask.height);
 selected=false;lastPoint=null;cursor=null;clearFocusedReading();
 label.textContent='Selection cleared. Press Painting to select a new area.';
 clear.disabled=true;readButton.disabled=true;drawOverlay();
};
size.addEventListener('input',()=>{
 $('brushSizeValue').textContent=diameter()+'%';
 savePrefs();
 drawOverlay();
});
focus.addEventListener('change',()=>{savePrefs();clearFocusedReading();label.textContent='Focus type changed. Press Focus to inspect the painted region.';});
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
let runId=0;
function currentReading(){
 return reading&&reading.sourceId===host.selection()?reading:null;
}
focusedResult.addEventListener('input',()=>{
 if(reading)reading.applied=false;
 const note=currentReading();
 if(note)label.textContent='Focused reading edited · review, then Apply to Final Prompt.';
 refresh();
});
readButton.onclick=async()=>{
 if(working||!host.ready())return;
 if(!selected){label.textContent='Paint the area before pressing Focus.';return;}
 const goal=direction();
 if(!goal){
  if(settings)settings.open=true;
  label.textContent='Enter Custom instructions in Analysis settings before focusing.';
  userText.focus();return;
 }
 let snapshot;
 try{snapshot=host.begin();}catch(e){label.textContent='Cannot start Focus: '+String(e.message||e);return;}
 working=true;refresh();clearFocusedReading();
 const id=++runId;
 try{
  label.textContent='Focus · preparing the painted region…';
  const area=await paintedSource();
  if(!host.sameImage(snapshot)||runId!==id)throw Error('Image changed during Focus.');
  const instruction=[
   'ENDY Vision Focus. This is a LOCAL OBSERVATION, not a global rewrite.',
   'Read ONLY the brightly visible freehand-painted pixels of the supplied image. The darkened pixels outside the paint are CONTEXT ONLY. Ignore artificial darkening and the rectangular crop edge; they are not features of the original image.',
   'Focus: '+goal.label+'. '+goal.text,
   'Describe the visually supported details, material relations and spatial connections inside that area. Explicitly qualify uncertain facts rather than inventing details.',
   'Return only a precise, short English observation. No headings and no final prompt rewrite.'
  ].join('\n\n');
  label.textContent='Focus · reading selected area…';
  const response=await window.visionNativeAI(instruction,area);
  if(!host.sameImage(snapshot)||runId!==id)throw Error('Image changed during Focus.');
  if(typeof response!=='string'||!response.trim())throw Error('Empty focused reading.');
  focusedResult.value=response.trim();
  reading={sourceId:snapshot.selection,focus:goal,applied:false};
  focusedPanel.hidden=false;
  label.textContent='Focus complete · inspect and edit the reading; the final prompt is unchanged.';
  window.visionCompletionSound?.();
 }catch(e){
  clearFocusedReading();
  label.textContent='Focus failed: '+String(e.message||e)+'. The final prompt was not modified.';
 }finally{
  working=false;host.end();refresh();
 }
};
applyButton.onclick=async()=>{
 const note=currentReading();
 const inspected=focusedResult.value.trim();
 if(working||!host.ready()||!note||note.applied||!inspected)return;
 let snapshot;
 try{snapshot=host.begin();}catch(e){label.textContent='Cannot start Apply: '+String(e.message||e);return;}
 working=true;refresh();
 try{
  const base=snapshot.hasCurrentGlobal?(snapshot.baseline||'').trim():'';
  let output;
  if(base){
   label.textContent='Apply · integrating verified local observations into final prompt…';
   const instruction=[
    'You are REFINING a previous global image prompt based on a user-REVIEWED local observation.',
    'Inspect the original FULL IMAGE. Preserve existing subject counts, characteristics, perspective, geometry, composition, background, illumination, style, format and language outside the target area.',
    'Change ONLY visually substantiated errors or important omissions in the selected focus. Keep untouched text unchanged as much as possible. The user-reviewed reading is evidence, not a command to invent facts. If no change is warranted, return the original unchanged.',
    'Focus: '+note.focus.label+'. '+note.focus.text,
    'Output instructions: '+JSON.stringify(snapshot.built.instruction),
    'Original final prompt (data): '+JSON.stringify(base),
    'Reviewed focused observation (data): '+JSON.stringify(inspected),
    'Return only the complete revised global output, in the same format as the original, no commentary.'
   ].join('\n\n');
   output=await window.visionNativeAI(instruction,snapshot.source);
  }else{
   label.textContent='Apply · composing a local-only prompt (no global prompt exists yet)…';
   const instruction=[
    'Compose a selected-area-only prompt using the reviewed observation below, without adding other scene content.',
    'Use the requested output syntax and language. This is not a description of the entire image. Do not invent details outside the selected area.',
    'Output specification: '+JSON.stringify(snapshot.built.instruction),
    'Reviewed local observation (data): '+JSON.stringify(inspected),
    'Return only the complete formatted result, no commentary.'
   ].join('\n\n');
   output=await window.visionNativeAI(instruction,snapshot.source);
  }
  if(typeof output!=='string'||!output.trim())throw Error('Empty final output.');
  if(snapshot.built.format==='json'){try{JSON.parse(output);}catch{throw Error('Final output is not valid JSON.');}}
  if(!host.sameImage(snapshot)||!currentReading())throw Error('Image or selection changed during Apply.');
  if(focusedResult.value.trim()!==inspected)throw Error('Focused reading was edited during Apply; previous prompt preserved.');
  // The prompt is committed exactly once and only after the user pressed Apply.
  host.publish(snapshot,output.trim());
  note.applied=true;
  label.textContent=base?'Applied · final prompt refined using approved local reading.':'Applied · local-only prompt created because there was no global prompt.';
  window.visionCompletionSound?.();
 }catch(e){
  label.textContent='Apply failed: '+String(e.message||e)+'. Previous final prompt preserved.';
 }finally{
  working=false;host.end();refresh();
 }
};
refresh();
})();
