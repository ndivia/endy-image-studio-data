/* ENDY Vision v0.8.2 — 3ND-RY RC1.6 connector.
 * Only Vision is changed. Standalone uses the existing 3ND-RY guest in a
 * floating iframe; Image-hosted Vision reuses Image's Refine relay, no duplicate.
 * RC1.6 Image does NOT expose a Comment relay for hosted Vision.
 */
(function(){
'use strict';
const byId=id=>document.getElementById(id);
const tool=byId('visionAssistantTool'),button=byId('visionAssistantButton');
const menu=byId('visionAssistantMenu'),comment=byId('visionAssistantComment');
const refine=byId('visionAssistantRefine'),output=byId('out'),status=byId('sendStatus');
if(!tool||!button||!menu||!comment||!refine||!output||!status)return;
const NS='3ndry-image-bridge/0.4.15',HOST_NS='3ndry-vision-refine/1';
const GUEST_URL='https://null.perchance.org/endy-companion';
const isPerchanceOrigin=origin=>{try{const u=new URL(origin);return u.protocol==='https:'&&(u.hostname==='perchance.org'||u.hostname.endsWith('.perchance.org'));}catch{return false;}};
let guestOrigin=null;
const FIELDS=['scene','character','style','prompt'];
let frame=null,token=null,connected=false,hostPending=null,guestPending=null,pendingExport=null;
let mode='checking';
const hostOrigin=()=>typeof window.endyVisionGetImageHostOrigin==='function'?window.endyVisionGetImageHostOrigin():null;
const newId=()=>crypto.randomUUID();
const field=()=>FIELDS.includes(window.visionOutputPreset)?window.visionOutputPreset:'prompt';
// An iframe postMessage does not reliably preserve the user activation
// needed for opening a new Image tab. Use a click inside Vision instead.
const confirmExport=document.createElement('button');
confirmExport.type='button';
confirmExport.id='visionAssistantTransferConfirm';
confirmExport.textContent='Open & Send to Image';
function note(message){
 status.textContent=message;
 if(pendingExport&&!pendingExport.sending)status.append(' ',confirmExport);
}
function closeMenu(){menu.hidden=true;button.setAttribute('aria-expanded','false');}
function update(){
 const hosted=!!hostOrigin();
 tool.dataset.connected=String(hosted||connected);
 comment.disabled=mode==='checking'||hosted||!connected;
 refine.disabled=mode==='checking'||!(hosted||connected);
 comment.title=hosted?'Comment from an Image-hosted Vision requires a host relay, which RC1.6 does not provide.':'Discuss the current Vision result in 3ND-RY.';
 refine.title='Check coherence and propose a revised prompt using the existing 3ND-RY.';
}
button.addEventListener('click',()=>{
 if(!output.value.trim()){note('Generate or enter a Vision result before using 3ND-RY.');return;}
 menu.hidden=!menu.hidden;
 button.setAttribute('aria-expanded',String(!menu.hidden));
 if(!menu.hidden)update();
});
document.addEventListener('pointerdown',e=>{if(!tool.contains(e.target))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
function guestPost(data){if(frame?.contentWindow&&token&&guestOrigin)frame.contentWindow.postMessage({...data,ns:NS,token},guestOrigin);}
function disposeGuest(){
 if(guestPending){clearTimeout(guestPending.timer);guestPending=null;}
 connected=false;token=null;guestOrigin=null;pendingExport=null;
 if(frame){frame.remove();frame=null;}
}
function setMode(){
 if(hostOrigin()){
  if(mode!=='host'){mode='host';disposeGuest();}
 }else if(mode==='checking')mode='standalone';
 update();
}
window.addEventListener('endy-vision-image-host-ack',setMode);
function mountGuest(){
 if(hostOrigin()||frame||mode==='host')return;
 mode='standalone';
 frame=document.createElement('iframe');
 frame.id='visionAssistantFrame';
 frame.title='3ND-RY floating assistant';
 frame.referrerPolicy='no-referrer';
 frame.setAttribute('allow','clipboard-write');
 frame.src=GUEST_URL;
 document.body.appendChild(frame);
 update();
}
function sendGuest(intent,text,route){
 if(!connected||!frame||!token){note('3ND-RY is not connected yet.');return;}
 const requestId=newId();
 const timer=setTimeout(()=>{
  if(guestPending?.requestId!==requestId)return;
  guestPending=null;note('3ND-RY did not acknowledge. Check the chat before retrying.');
 },15000);
 guestPending={requestId,field:route,intent,timer};
 note('Sending Vision '+route+' to 3ND-RY ('+intent+')…');
 // Reveal the already-connected iframe immediately. Do not rely solely on
 // the guest's later "ui open" event to make a display:none iframe visible.
 frame.classList.add('open');
 guestPost({type:'field_import',requestId,field:route,text,intent,source:'vision'});
}
function sendHostRefine(text,route){
 const origin=hostOrigin();
 if(!origin){note('Image host is unavailable.');return;}
 const requestId=newId();
 const timer=setTimeout(()=>{
  if(hostPending?.requestId!==requestId)return;
  hostPending=null;note('Image did not confirm delivery to 3ND-RY. Check the chat before retrying.');
 },15000);
 hostPending={requestId,field:route,timer};
 note('Asking Image to pass Vision Refine to 3ND-RY…');
 window.parent.postMessage({ns:HOST_NS,type:'refine',requestId,field:route,text},origin);
}
function submit(intent){
 closeMenu();
 const text=output.value.trim();
 if(!text){note('Generated output is empty.');return;}
 if(text.length>4000){note('3ND-RY accepts a maximum of 4,000 characters; nothing sent.');return;}
 if(hostPending||guestPending){note('A 3ND-RY request is still awaiting acknowledgement.');return;}
 const route=field();
 if(hostOrigin()){
  if(intent!=='refine'){note('Comment from the Image overlay is not supported by RC1.6; no request sent.');return;}
  sendHostRefine(text,route);
 }else sendGuest(intent,text,route);
}
confirmExport.addEventListener('click',()=>{
 const draft=pendingExport;
 if(!draft||draft.sending)return;
 if(typeof window.visionSendToImage!=='function'){
  pendingExport=null;
  note('Vision → Image sender is unavailable. Nothing was sent.');
  guestPost({type:'transfer_ack',requestId:draft.requestId,field:draft.field,ok:false,message:'Sender unavailable.'});
  return;
 }
 draft.sending=true;
 // Start the existing Vision sender synchronously inside the user's click.
 let task;
 try{task=window.visionSendToImage(draft.text,draft.field);}
 catch(err){task=Promise.reject(err);}
 note('Waiting for Image to confirm receipt of the '+draft.field+' prompt…');
 Promise.resolve(task).then(result=>{
  if(pendingExport!==draft)return;
  pendingExport=null;
  const applied=result?.status==='applied';
  const reason=applied?'Image confirmed receipt of the '+draft.field+' prompt.'
    :result?.status==='cancelled'?'Transfer cancelled. Image was not changed.'
    :result?.status==='launched'?'Image opened, but delivery has NOT been confirmed. Check its target field.'
    :'Image has not confirmed the transfer. Check its target field.';
  note(reason);
  guestPost({type:'transfer_ack',requestId:draft.requestId,field:draft.field,ok:applied,message:reason});
 }).catch(err=>{
  if(pendingExport!==draft)return;
  pendingExport=null;
  const reason='Image transfer failed or outcome unknown: '+String(err?.message||err)+'. Check Image before retrying.';
  note(reason);
  guestPost({type:'transfer_ack',requestId:draft.requestId,field:draft.field,ok:false,message:reason});
 });
});
comment.addEventListener('click',()=>submit('comment'));
refine.addEventListener('click',()=>submit('refine'));
window.addEventListener('message',e=>{
 const d=e.data;
 if(!d||typeof d!=='object')return;
 const host=hostOrigin();
 if(host&&e.source===window.parent&&e.origin===host&&d.ns===HOST_NS&&d.type==='refine_ack'&&hostPending&&d.requestId===hostPending.requestId){
  clearTimeout(hostPending.timer);hostPending=null;
  note(d.ok?'Refine accepted by 3ND-RY. Check the chat; AI generation may still be running.':'Refine rejected: '+String(d.message||'unknown reason'));
  return;
 }
 if(!frame||e.source!==frame.contentWindow||!isPerchanceOrigin(e.origin)||d.ns!==NS||mode==='host')return;
 if(d.type==='ready'){
  if(d.v!=='0.4.15')return;
  connected=false;guestOrigin=e.origin;token=newId();
  guestPost({type:'init',fields:FIELDS,studio:'vision'});
  note('Connecting Vision to 3ND-RY…');
  update();return;
 }
 if(!token||d.token!==token)return;
 if(d.type==='ready_ack'){
  connected=true;
  frame.classList.toggle('open',!!d.open);
  frame.classList.toggle('expanded',!!d.open&&!!d.expanded);
  frame.classList.toggle('bottom',d.position==='bottom');
  update();return;
 }
 if(d.type==='ui'){
  frame.classList.toggle('open',!!d.open);
  frame.classList.toggle('expanded',!!d.open&&!!d.expanded);
  frame.classList.toggle('bottom',d.position==='bottom');return;
 }
 if(d.type==='field_import_ack'&&guestPending&&d.requestId===guestPending.requestId&&d.field===guestPending.field){
  const completed=guestPending;
  clearTimeout(completed.timer);guestPending=null;
  const guestMessage=typeof d.message==='string'&&d.message.trim()?d.message.trim():'No explanation returned';
  // A context-only import is NOT a successful Comment/Refine AI request.
  if(d.ok&&/no AI request (?:was )?made|no AI request started|text received in chat/i.test(guestMessage)){
    note('3ND-RY imported the text but did NOT start '+completed.intent+'. Check that the RC1.6 assistant is installed. '+guestMessage);
  }else{
    note('3ND-RY '+completed.intent+(d.ok?' accepted: ':' did not start: ')+guestMessage);
  }
  return;
 }
 // A prompt exported from the assistant's chat arrives asynchronously from
 // its iframe. Stage it for a direct, user-authorized Vision click.
 if(d.type==='transfer'&&typeof d.requestId==='string'&&d.requestId.length<120){
  const route=d.field,txt=d.text,requestedMode=d.mode;
  const reply=(ok,message)=>guestPost({type:'transfer_ack',requestId:d.requestId,field:route,ok,message});
  if(!connected)return;
  if(!FIELDS.includes(route)||typeof txt!=='string'||!txt.trim()||txt.length>6000)return reply(false,'Invalid exported prompt.');
  if(!['auto','append','replace'].includes(requestedMode))return reply(false,'Invalid transfer mode.');
  if(requestedMode!=='auto')return reply(false,'Vision can route text, but cannot enforce Append or Replace in Image. Choose Auto.');
  if(typeof window.visionSendToImage!=='function')return reply(false,'Vision → Image sender is unavailable.');
  if(hostPending||guestPending)return reply(false,'Another transfer is in progress.');
  if(pendingExport)return reply(false,'A 3ND-RY prompt is already awaiting confirmation in Vision.');
  pendingExport={requestId:d.requestId,field:route,text:txt,sending:false};
  note('3ND-RY '+route+' prompt ready. Confirm the transfer in Vision:');
  return;
 }

});
setMode();
// Give the Image parent time to acknowledge the host before creating a local dock.
setTimeout(()=>{if(!hostOrigin())mountGuest();},1200);
})();