'use strict';
const $=id=>document.getElementById(id), protocol='endy-vision/1';
let expected='', frame=null, peer=null, session='', pending=null, image=null, previewUrl='', connected=false;
const log=m=>{$('log').textContent+=new Date().toISOString().slice(11,19)+' '+m+'\n';};
const status=m=>{$('status').textContent=m;log(m);};
function refresh(){ $('ping').disabled=!connected||!!pending; $('analyze').disabled=!connected||!image||!!pending; }
function clearPending(){if(pending)clearTimeout(pending.timer);pending=null;refresh();}
function validOrigin(s){const u=new URL(s);if(!['https:','http:'].includes(u.protocol)||u.origin!==s.replace(/\/$/,''))throw Error('Inserire solo un’origine HTTP(S), senza percorso');return u.origin;}
function isDescendant(candidate, parent, depth=0){if(candidate===parent)return true;if(depth>8)return false;try{for(let i=0;i<parent.length;i++)if(isDescendant(candidate,parent.frames[i],depth+1))return true;}catch{}return false;}
$('connect').onclick=()=>{try{const u=new URL($('url').value);if(!['https:','http:'].includes(u.protocol))throw Error('URL non valido');expected=validOrigin($('origin').value.trim());clearPending();peer=null;connected=false;session=crypto.randomUUID();refresh();frame=document.createElement('iframe');frame.title='Vision bridge';$('frame').replaceChildren(frame);frame.src=u.href;status('In attesa del bridge: premere Attiva bridge nel riquadro.');}catch(e){status(e.message);}};
window.addEventListener('message',e=>{const d=e.data;if(!frame||e.origin!==expected||!d||d.protocol!==protocol)return;
 if(d.type==='ready'&&!peer&&isDescendant(e.source,frame.contentWindow)){peer=e.source;peer.postMessage({protocol,type:'hello',session},expected);return;}
 if(e.source!==peer||d.session!==session)return;
 if(d.type==='helloAck'){connected=true;status('Handshake OK'+(d.mock?' — MOTORE SIMULATO':''));refresh();return;}
 if(!pending||d.id!==pending.id)return;
 if(d.type==='result'||d.type==='error'){const elapsed=Math.round(performance.now()-pending.start);clearPending();$('out').textContent=d.type==='result'?String(d.text):String(d.error);$('copy').disabled=d.type!=='result';status(d.type==='result'?`Risposta ricevuta (${elapsed} ms)${d.mock?' — SIMULAZIONE':''}`:`Errore bridge: ${d.error}`);}
});
$('file').onchange=()=>{const f=$('file').files[0];image=null;if(previewUrl)URL.revokeObjectURL(previewUrl);$('preview').hidden=true;if(f){if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>10*1024*1024){status('Formato o dimensione non validi');}else{image=f;previewUrl=URL.createObjectURL(f);$('preview').src=previewUrl;$('preview').hidden=false;log(`Immagine selezionata: ${f.type}, ${f.size} byte`);}}refresh();};
function send(kind){if(!connected||pending||!peer||(kind==='vision'&&!image))return;const id=crypto.randomUUID();pending={id,start:performance.now(),timer:setTimeout(()=>{clearPending();status('Timeout: esito non noto. Non ripetere automaticamente.');},180000)};refresh();$('out').textContent='';$('copy').disabled=true;try{peer.postMessage({protocol,session,id,type:'request',kind,instruction:kind==='text'?'Reply with exactly: EN DY OK'.replace('EN DY','ENDY'):$('instruction').value.trim(),image:kind==='vision'?image:null},expected);status('Richiesta inviata: '+kind);}catch(e){clearPending();status(e.message);}}
$('ping').onclick=()=>send('text');$('analyze').onclick=()=>send('vision');$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('out').textContent);log('Copiato');}catch(e){log('Copia non riuscita: '+e.message);}};
