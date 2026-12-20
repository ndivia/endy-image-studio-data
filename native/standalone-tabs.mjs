// ENDY Vision -> Image standalone sender.
// Mirrors Character's confirmed independent-tab flow; Bridge 1.0, text.apply only.
import {createBridge} from 'https://cdn.jsdelivr.net/gh/ndivia/endy-studio-bridge@eef772a5ef393e9b9750715df0d458620021b926/src/bridge.mjs';
import {createWindowTransport} from 'https://cdn.jsdelivr.net/gh/ndivia/endy-studio-bridge@eef772a5ef393e9b9750715df0d458620021b926/src/transport.mjs';

const IMAGE_ORIGIN = 'https://3dafbbb85bce714e59299643c4bc58e7.perchance.org';
const VISION_ORIGIN = 'https://c9f897691a5aaa263f5cf1a915b20b4a.perchance.org';
const PROTOCOL = 'endy.tabs.probe';
const params = new URLSearchParams(location.search);
const btn = document.getElementById('sendToImage');
const note = document.getElementById('sendStatus');

// Embedded Vision uses the Image-owned local adapter instead of this module.
if (btn && note && !window.visionSendToImage &&
    location.origin === VISION_ORIGIN &&
    !params.has('bridgeLaunchId') && !params.has('parentOrigin')) {
  let tab = null, partner = null, transport = null, session = null;
  let launchId = null, phase = 'standalone', disposed = false, probeTimer = null;
  let pending = null, busy = false, connectTimer = null;

  function refreshButton() { btn.disabled = busy || !document.getElementById('out')?.value.trim(); }
  function feedback(message) { note.textContent = message; }
  function settle(result, error = null) {
    const p = pending;
    pending = null;
    if (!p) return;
    if (error) p.reject(error);
    else p.resolve(result);
  }
  function clearConnection() {
    clearTimeout(connectTimer);connectTimer=null;
    clearInterval(probeTimer);probeTimer=null;
    try { session?.close(); } catch {}
    try { transport?.close(); } catch {}
    session=null;transport=null;partner=null;tab=null;launchId=null;
    phase='standalone';
  }
  function ownsWindow(w) {
    if (!w || !tab || tab.closed) return false;
    // Verify the exact window.open result or its nested descendants. Perchance
    // can wrap the native Image iframe inside more than one frame.
    const queue=[{win:tab,depth:0}],seen=new Set();
    while(queue.length && seen.size<40) {
      const {win,depth}=queue.shift();
      if(!win || seen.has(win))continue;
      if(win===w)return true;
      seen.add(win);
      if(depth>=8)continue;
      try {
        const count=Math.min(win.length,40);
        for(let i=0;i<count;i++)queue.push({win:win.frames[i],depth:depth+1});
      } catch {}
    }
    return false;
  }
  // Mobile tabs can pause the opener's timers. This is a reciprocal, text-free
  // availability beacon on the existing authenticated WindowProxy route.
  // Image validates the exact sender origin, opener ancestry and launch ID,
  // then replies with the established image.hello bootstrap.
  function announceVisionAvailable() {
    if(disposed || phase!=='opening' || !tab || tab.closed || !launchId)return;
    const queue=[{win:tab,depth:0}],seen=new Set();
    while(queue.length && seen.size<40) {
      const {win,depth}=queue.shift();
      if(!win || seen.has(win))continue;
      seen.add(win);
      try {
        win.postMessage({protocol:PROTOCOL,version:'1.0',type:'vision.available',launchId},IMAGE_ORIGIN);
      } catch {}
      if(depth>=8)continue;
      try {
        for(let i=0,n=Math.min(win.length,40);i<n;i++)queue.push({win:win.frames[i],depth:depth+1});
      } catch {}
    }
  }
  async function sendConnected(payload) {
    if (busy || disposed || session?.state !== 'ready') throw Error('NOT_CONNECTED');
    busy=true;phase='sending';refreshButton();
    try {
      const answer=await session.sendContribution('text.apply', payload);
      if (answer.status === 'applied') {phase='ready';return answer;}
      if (answer.status === 'cancelled') {phase='ready';return answer;}
      phase='ready';throw Error('NOT_APPLIED');
    } catch (e) {
      if (session?.state==='closed' || ['TIMEOUT_UNKNOWN_OUTCOME','DISCONNECTED_UNKNOWN_OUTCOME','DISCONNECTED'].includes(e?.message)) {
        clearConnection();
        throw Error('UNCONFIRMED_OUTCOME_CHECK_IMAGE_BEFORE_RETRY');
      }
      phase='ready';throw e;
    } finally { busy=false;refreshButton(); }
  }
  async function onMessage(e) {
    if (disposed || phase!=='opening' || e.origin!==IMAGE_ORIGIN || !ownsWindow(e.source)) return;
    const m=e.data;
    if (!m || m.protocol!==PROTOCOL || m.version!=='1.0' || m.launchId!==launchId) return;
    if (m.type==='image.hello' && !session) {
      partner=e.source;
      feedback('Image found. Negotiating Bridge…');
      try {
        transport=createWindowTransport({localWindow:window,peerWindow:partner,peerOrigin:IMAGE_ORIGIN});
        session=createBridge({transport,local:'vision',peer:'image',initiator:true,capabilities:['text.apply','session.close']});
        partner.postMessage({protocol:PROTOCOL,version:'1.0',type:'vision.ack',launchId},IMAGE_ORIGIN);
      } catch (err) {
        clearConnection();settle(null,err);
      }
    } else if (m.type==='image.ready' && e.source===partner && session?.state==='idle') {
      try {
        feedback('Connecting to Image…');
        await session.connect();
        if (!session.capabilities.includes('text.apply')) throw Error('ACTION_NOT_NEGOTIATED');
        clearTimeout(connectTimer);connectTimer=null;
        clearInterval(probeTimer);probeTimer=null;
        phase='ready';
        const snapshot=pending?.payload;
        if (!snapshot) return;
        // Exactly one send attempt for the immutable snapshot captured at Open & Send.
        try { const result=await sendConnected(snapshot);settle(result); }
        catch (err) {settle(null,err);}
      } catch (err) {
        clearConnection();settle(null,err);
      }
    }
  }

  // Android may suspend Vision immediately after opening the new Image tab.
  // Copy on the explicit Open & Send gesture to provide a secure manual fallback.
  // Neither prompts nor clipboard data enter URLs, BroadcastChannel or storage.
  function copyForAndroid(text) {
    if(!/android/i.test(navigator.userAgent))return;
    const field=document.createElement('textarea');
    field.value=text;field.setAttribute('readonly','');
    field.style.cssText='position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
    const oldFocus=document.activeElement;
    document.body.appendChild(field);
    let copied=false;
    try{field.focus();field.select();copied=document.execCommand('copy');}
    catch{}
    field.remove();
    try{oldFocus?.focus?.({preventScroll:true});}catch{}
    if(!copied && navigator.clipboard?.writeText){
      // Start under the same user gesture; do not await before window.open.
      void navigator.clipboard.writeText(text).catch(()=>{});
    }
  }
  function openDialog(text) {
    return new Promise((resolve,reject)=>{
      const dialog=document.createElement('dialog');
      dialog.setAttribute('aria-label','Open ENDY Image Studio');
      dialog.style.cssText='max-width:min(440px,90vw);border:1px solid #6f8198;border-radius:12px;background:#1a2535;color:#f5f7fb;padding:20px;box-shadow:0 12px 50px #0008';
      const title=document.createElement('h3');title.textContent='Send Vision prompt to ENDY Image Studio?';
      const explanation=document.createElement('p');
      explanation.textContent=/android/i.test(navigator.userAgent)
        ? 'Open Image and try sending automatically. Android may pause Vision; the prompt will also be copied to the clipboard for a manual Paste in Image if needed.'
        : 'Open Image in a separate tab and automatically add the current Vision prompt once connected?';
      const actions=document.createElement('div');actions.style.cssText='display:flex;justify-content:flex-end;gap:12px';
      const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';
      const accept=document.createElement('button');accept.type='button';accept.textContent='Open & Send';
      actions.append(cancel,accept);dialog.append(title,explanation,actions);document.body.append(dialog);
      let decided=false;
      function close(){if(dialog.open)dialog.close();dialog.remove();}
      function cancelTransfer(){if(decided)return;decided=true;close();resolve({status:'cancelled'});}
      cancel.onclick=cancelTransfer;
      dialog.addEventListener('cancel',e=>{e.preventDefault();cancelTransfer();});
      accept.onclick=()=>{
        if(decided)return;
        // Preserve the user activation: no await before window.open.
        copyForAndroid(text);
        const id=crypto.randomUUID();
        const url=new URL(IMAGE_ORIGIN+'/endy-image');
        url.searchParams.set('endyTabsLaunch',id);
        // UI hint only. The receiver does not trust this query value to
        // authenticate a peer; Bridge origin/window/session checks still apply.
        url.searchParams.set('endyTabsSource','vision');
        const opened=window.open(url.href,'_blank');
        if (!opened) { decided=true;close();reject(Error('POPUP_BLOCKED'));return; }
        decided=true;close();
        clearConnection();
        tab=opened;launchId=id;phase='opening';
        if(/android/i.test(navigator.userAgent)){
          // Android background tabs may not complete the cross-tab handshake.
          // Keep the handshake and its one attempt alive, but return control
          // to Vision's button instead of leaving it permanently "Sending".
          pending={
            payload:{text},
            resolve:outcome=>feedback(outcome.status==='applied'
              ? 'Confirmed: Vision prompt applied in Image.'
              : 'Image opened, but the transfer was not applied. Use the Android fallback.'),
            reject:()=>feedback('No confirmed transfer. Use the Android Paste Vision fallback in Image.')
          };
          resolve({status:'launched'});
        } else {
          pending={payload:{text},resolve,reject};
        }
        feedback(/android/i.test(navigator.userAgent)
          ? 'Android: Image opened. If transfer does not start, return briefly to Vision.'
          : 'Image opened. Waiting for the Bridge handshake…');
        // On Android the new tab often freezes the original Vision context.
        // Probe from Vision on reactivation as well as from Image.
        announceVisionAvailable();
        probeTimer=setInterval(announceVisionAvailable,1000);
        connectTimer=setTimeout(()=>{
          if (phase==='opening' && launchId===id) {
            feedback('Image did not confirm the connection. No automatic retry.');
            clearConnection();settle(null,Error('CONNECTION_TIMEOUT_NO_TRANSFER_CONFIRMED'));
          }
        },120000);
      };
      try {dialog.showModal();}catch(e){dialog.remove();reject(e);}
    });
  }

  window.visionSendToImage=async text=>{
    const value=String(text||'');
    if(!value.trim())throw Error('EMPTY_VISION_TEXT');
    // Same 1 MiB Bridge envelope budget as Character; fail before opening a tab.
    if(new TextEncoder().encode(value).length>900000)throw Error('VISION_TEXT_TOO_LONG');
    if(disposed||busy||phase==='opening')throw Error('TRANSFER_ALREADY_IN_PROGRESS');
    if(session?.state==='closed' || tab?.closed)clearConnection();
    if(session?.state==='ready')return sendConnected({text:value});
    return openDialog(value);
  };

  window.addEventListener('message',onMessage);
  const onResume=()=>{if(document.visibilityState==='visible')announceVisionAvailable();};
  document.addEventListener('visibilitychange',onResume);
  window.addEventListener('pageshow',onResume);
  window.addEventListener('pagehide',()=>{
    document.removeEventListener('visibilitychange',onResume);
    window.removeEventListener('pageshow',onResume);
    disposed=true;window.removeEventListener('message',onMessage);
    if(pending)settle(null,Error('DISCONNECTED_UNKNOWN_OUTCOME'));
    clearConnection();
  },{once:true});
  setInterval(()=>{if(!disposed && tab?.closed && phase!=='opening' && !busy)clearConnection();},1200);
  feedback('Standalone · Send to Image opens an independent tab when needed.');
  // Refresh the existing Vision button without replacing its own click handler.
  document.getElementById('out')?.dispatchEvent(new Event('input',{bubbles:true}));
  refreshButton();
}
