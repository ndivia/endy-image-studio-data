'use strict';
const $=id=>document.getElementById(id), protocol='endy-vision/1';
let expected='', frame=null, popup=null, peer=null, session='', pending=null, image=null, previewUrl='', connected=false, popupTimer=null, handshakeTimer=null;
const log=m=>{$('log').textContent+=new Date().toISOString().slice(11,19)+' '+m+'\n';};
const status=m=>{$('status').textContent=m;log(m);};
function refresh(){
  $('ping').disabled=!connected||!!pending;
  $('analyze').disabled=!connected||!image||!!pending||!window.visionConfigReady;
  $('connect').disabled=!!pending;
}
function clearPending(){if(pending)clearTimeout(pending.timer);pending=null;refresh();}
function stopHandshake(){clearTimeout(handshakeTimer);handshakeTimer=null;}
function disconnect(message){
  connected=false;peer=null;session='';stopHandshake();clearPending();
  if(message)status(message);
}
function resetConnection(){
  disconnect();clearInterval(popupTimer);popupTimer=null;
  if(popup&&!popup.closed)popup.close();
  popup=null;frame=null;$('frame').replaceChildren();
}
function validOrigin(s){
  const u=new URL(s);
  if(u.protocol!=='https:'||u.origin!==s.replace(/\/$/,''))throw Error('Inserire solo un’origine HTTPS, senza percorso');
  return u.origin;
}
function isDescendant(candidate,parent,depth=0){
  if(!parent||!candidate||depth>8)return false;
  if(candidate===parent)return true;
  try{for(let i=0;i<parent.length;i++)if(isDescendant(candidate,parent.frames[i],depth+1))return true;}catch{}
  return false;
}
$('connect').onclick=()=>{
  if(pending)return;
  try{
    const u=new URL($('url').value.trim());
    if(u.protocol!=='https:')throw Error('URL HTTPS richiesto');
    const origin=validOrigin($('origin').value.trim());
    resetConnection();expected=origin;session=crypto.randomUUID();
    const mode=$('transport')?.value||'popup';
    if(mode==='popup'){
      popup=window.open(u.href,'_blank','popup,width=780,height=700');
      if(!popup){disconnect('Popup bloccato dal browser.');return;}
      status('Popup aperto: premere Attiva popup nella finestra Perchance.');
      popupTimer=setInterval(()=>{
        if(popup&&popup.closed){
          clearInterval(popupTimer);popupTimer=null;popup=null;
          disconnect('Popup chiuso o collegamento interrotto dalle politiche del browser.');
        }
      },1000);
    }else{
      frame=document.createElement('iframe');frame.title='Vision bridge';
      $('frame').replaceChildren(frame);frame.src=u.href;
      status('Iframe diagnostico: premere Attiva iframe nel riquadro.');
    }
    handshakeTimer=setTimeout(()=>{if(!connected)status('Handshake non ricevuto. Controllare origine, attivazione e politiche del browser.');},60000);
  }catch(e){status(e.message);}
};
window.addEventListener('message',e=>{
  const d=e.data, parent=popup||frame?.contentWindow;
  if(!parent||!session||e.origin!==expected||!d||d.protocol!==protocol)return;
  if(d.type==='ready'&&!connected&&(!peer||peer===e.source)&&isDescendant(e.source,parent)){
    peer=e.source;
    peer.postMessage({protocol,type:'hello',session},expected);return;
  }
  if(e.source!==peer||d.session!==session)return;
  if(d.type==='helloAck'){
    stopHandshake();connected=true;
    status('Handshake OK — '+(popup?'popup':'iframe')+(d.mock?' — MOTORE SIMULATO':''));
    refresh();return;
  }
  if(!pending||d.id!==pending.id)return;
  if(d.type==='result'||d.type==='error'){
    const elapsed=Math.round(performance.now()-pending.start),format=pending.format;clearPending();
    $('out').value=d.type==='result'?String(d.text):'';
    window.visionOutput?.(d.type==='result'?String(d.text):'',format);
    status(d.type==='result'?`Risposta ricevuta (${elapsed} ms)${d.mock?' — SIMULAZIONE':''}`:`Errore bridge: ${d.error}`);
  }
});
function selectImage(f){
  image=null;
  if(previewUrl)URL.revokeObjectURL(previewUrl);
  $('preview').hidden=true;
  if(f){
    if(!['image/png','image/jpeg','image/webp'].includes(f.type)||!f.size||f.size>10*1024*1024){status('Formato o dimensione non validi');}
    else{image=f;previewUrl=URL.createObjectURL(f);$('preview').src=previewUrl;$('preview').hidden=false;log(`Immagine selezionata: ${f.type}, ${f.size} byte`);}
  }
  refresh();
}
$('file').onchange=()=>selectImage($('file').files[0]);
function send(kind){
  if(!connected||pending||!peer||(kind==='vision'&&!image))return;
  let instruction,format='text';
  try{if(kind==='text')instruction='Reply with exactly: ENDY OK';else{const built=window.buildVisionInstruction();instruction=built.instruction;format=built.format;}}catch(e){status(e.message);return;}
  if(!instruction||instruction.length>10000){status('Istruzione non valida');return;}
  const id=crypto.randomUUID();
  pending={id,format,start:performance.now(),timer:setTimeout(()=>{
    disconnect('Timeout: esito non noto. Non ripetere automaticamente. Riaprire il bridge per una nuova sessione.');
  },180000)};
  refresh();$('out').value='';window.visionOutput?.('','text');
  try{peer.postMessage({protocol,session,id,type:'request',kind,instruction,image:kind==='vision'?image:null},expected);status('Richiesta inviata: '+kind);}
  catch(e){disconnect('Invio non riuscito: '+e.message);}
}
$('ping').onclick=()=>send('text');$('analyze').onclick=()=>send('vision');
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('out').value);log('Copiato');}catch(e){log('Copia non riuscita: '+e.message);}};
