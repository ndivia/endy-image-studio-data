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
  let supportedRoutes=['prompt'];

  function refreshButton() { window.visionRefreshSendControls?.(); }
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
    supportedRoutes=['prompt'];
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
    if (!supportedRoutes.includes(payload.profile||'prompt'))throw Error('IMAGE_ROUTE_NOT_SUPPORTED');
    busy=true;phase='sending';refreshButton();
    try {
      const answer=await session.sendContribution('text.apply', payload);
      if (answer.status === 'applied') {
        // Bridge 1.0 intentionally reduces a successful handler response to
        // {status:'applied'}, discarding the handler's destination property.
        // The route was already validated against Image's advertised routes,
        // and the requested profile travelled in the validated text.apply payload.
        phase='ready';
        return answer;
      }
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
      supportedRoutes=Array.isArray(m.routes)?m.routes.filter(v=>['prompt','scene','character','style'].includes(v)):['prompt'];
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
        supportedRoutes=Array.isArray(m.routes)?m.routes.filter(v=>['prompt','scene','character','style'].includes(v)):['prompt'];
        feedback('Connecting to Image…');
        await session.connect();
        if (!session.capabilities.includes('text.apply')) throw Error('ACTION_NOT_NEGOTIATED');
        clearTimeout(connectTimer);connectTimer=null;
        clearInterval(probeTimer);probeTimer=null;
        phase='ready';
        const snapshot=pending?.payload;
        if (!snapshot) return;
        if(!supportedRoutes.includes(snapshot.profile||'prompt')){
          settle({status:'cancelled',reason:'IMAGE_ROUTE_NOT_SUPPORTED'});
          feedback('This Image version cannot receive '+(snapshot.profile||'prompt')+'. Update Image to enable routing.');
          return;
        }
        // Exactly one send attempt for the immutable snapshot captured at Open & Send.
        try { const result=await sendConnected(snapshot);settle(result); }
        catch (err) {settle(null,err);}
      } catch (err) {
        clearConnection();settle(null,err);
      }
    }
  }

  // One-tap Android path: use the EXISTING visible output textarea directly
  // under the user's Send to Image click. No modal, inert controls or async
  // clipboard promise that could lose user activation before window.open().
  function copyVisiblePrompt(text) {
    const output=document.getElementById('out');
    if(!output || typeof output.select!=='function' || output.value!==text)return false;
    const formerFocus=document.activeElement;
    const oldStart=output.selectionStart,oldEnd=output.selectionEnd;
    let copied=false;
    try {
      output.focus({preventScroll:true});
      output.select();
      copied=document.execCommand('copy')===true;
    } catch {}
    finally {
      try {
        if(Number.isInteger(oldStart)&&Number.isInteger(oldEnd))output.setSelectionRange(oldStart,oldEnd);
        if(formerFocus && formerFocus!==output)formerFocus.focus({preventScroll:true});
      } catch {}
    }
    return copied;
  }

  // Shared opener: the same Bridge launch/handshake for desktop and Android.
  // Never store the creative payload in URL, broadcast or local storage.
  function launchImage(text,profile,resolve,reject) {
    const id=crypto.randomUUID();
    const url=new URL(IMAGE_ORIGIN+'/endy-image');
    url.searchParams.set('endyTabsLaunch',id);
    url.searchParams.set('endyTabsSource','vision');
    url.searchParams.set('endyTabsTarget',profile);
    // Keep window.open synchronous inside the original click gesture.
    const opened=window.open(url.href,'_blank');
    if(!opened){reject(Error('POPUP_BLOCKED'));return;}
    clearConnection();
    tab=opened;launchId=id;phase='opening';
    if(/android/i.test(navigator.userAgent)){
      pending={
        payload:{text,profile},
        resolve:outcome=>feedback(outcome.status==='applied'
          ? 'Confirmed: Vision prompt applied in Image.'
          : 'Image opened but the automatic transfer was not applied. Paste into Image.'),
        reject:()=>feedback('No confirmed transfer. Paste the copied prompt into Image.')
      };
      resolve({status:'launched'});
    }else{
      pending={payload:{text,profile},resolve,reject};
    }
    feedback(/android/i.test(navigator.userAgent)
      ? 'Image opened. Paste the copied prompt if the Bridge is interrupted.'
      : 'Image opened. Waiting for the Bridge handshake…');
    announceVisionAvailable();
    probeTimer=setInterval(announceVisionAvailable,1000);
    connectTimer=setTimeout(()=>{
      if(phase==='opening'&&launchId===id){
        feedback('Image did not confirm the connection. No automatic retry.');
        clearConnection();settle(null,Error('CONNECTION_TIMEOUT_NO_TRANSFER_CONFIRMED'));
      }
    },120000);
  }

  // Only used on Android if the automatic copy is blocked by the browser,
  // and on desktop where the existing explicit confirmation is intentional.
  function openDialog(text,profile) {
    return new Promise((resolve,reject)=>{
      const dialog=document.createElement('dialog');
      dialog.setAttribute('aria-label','Open ENDY Image Studio');
      dialog.style.cssText='max-width:min(440px,90vw);border:1px solid #6f8198;border-radius:12px;background:#1a2535;color:#f5f7fb;padding:20px;box-shadow:0 12px 50px #0008';
      const title=document.createElement('h3');title.textContent='Send Vision prompt to ENDY Image Studio?';
      const android=/android/i.test(navigator.userAgent);
      const explanation=document.createElement('p');
      explanation.textContent=android
        ? 'Automatic copy was unavailable. Copy the current prompt here, then open Image. The Bridge will still be attempted.'
        : 'Open Image in a separate tab and automatically add the current Vision prompt once connected?';
      const actions=document.createElement('div');actions.style.cssText='display:flex;justify-content:flex-end;gap:12px;flex-wrap:wrap';
      const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';
      const accept=document.createElement('button');accept.type='button';accept.textContent=android?'Open Image':'Open & Send';
      accept.disabled=android;
      if(android){
        // Keep the text selectable inside the modal, never in an inert sibling.
        const area=document.createElement('textarea');
        area.value=text;area.readOnly=true;area.setAttribute('aria-label','Vision prompt for Android copy');
        area.style.cssText='display:block;width:100%;box-sizing:border-box;min-height:110px;max-height:160px;margin:10px 0;resize:vertical;font:13px/1.5 monospace;background:#0e1723;color:#f5f7fb;border:1px solid #6f8198;border-radius:6px;padding:8px';
        const copy=document.createElement('button');copy.type='button';copy.textContent='Copy prompt';copy.style.cssText='margin-right:auto';
        const copyStatus=document.createElement('p');copyStatus.setAttribute('role','status');
        copyStatus.style.cssText='font-size:12px;line-height:1.45;margin:8px 0';
        copyStatus.textContent='Copy is required for a reliable Android backup before opening Image.';
        const manual=document.createElement('label');manual.style.cssText='gap:8px;align-items:center;font-size:12px';
        const manualCheck=document.createElement('input');manualCheck.type='checkbox';
        manual.append(manualCheck,document.createTextNode('I copied the text manually'));
        manual.hidden=true;
        manualCheck.onchange=()=>{accept.disabled=!manualCheck.checked;};
        copy.onclick=async()=>{
          if(copy.disabled)return;
          copy.disabled=true;
          let copied=false;
          // Synchronous fallback runs within THIS explicit user gesture.
          try{area.focus({preventScroll:true});area.select();copied=document.execCommand('copy')===true;}catch{}
          if(!copied && navigator.clipboard?.writeText){
            try{await navigator.clipboard.writeText(text);copied=true;}catch{}
          }
          if(!dialog.open)return;
          if(copied){
            accept.disabled=false;manual.hidden=true;
            copyStatus.textContent='Copy reported successful. Tap Open Image. If transfer stalls, paste into the Android fallback panel.';
          }else{
            manual.hidden=false;manual.style.display='flex';
            copyStatus.textContent='Copy was blocked by the browser. Long-press the prompt above, choose Select all and Copy, then tick the checkbox.';
            try{area.focus({preventScroll:true});area.select();}catch{}
          }
          copy.disabled=false;
        };
        actions.append(copy);
        dialog.append(title,explanation,area,copyStatus,manual);
      }else dialog.append(title,explanation);
      actions.append(cancel,accept);dialog.append(actions);document.body.append(dialog);
      let decided=false;
      function close(){if(dialog.open)dialog.close();dialog.remove();}
      function cancelTransfer(){if(decided)return;decided=true;close();resolve({status:'cancelled'});}
      cancel.onclick=cancelTransfer;
      dialog.addEventListener('cancel',e=>{e.preventDefault();cancelTransfer();});
      accept.onclick=()=>{
        if(decided)return;
        decided=true;close();
        launchImage(text,profile,resolve,reject);
      };
      try {dialog.showModal();}catch(e){dialog.remove();reject(e);}
    });
  }

  window.visionSendToImage=async (text,profile='prompt')=>{
    if(!['prompt','scene','character','style'].includes(profile))throw Error('INVALID_VISION_DESTINATION');
    const value=String(text||'');
    if(!value.trim())throw Error('EMPTY_VISION_TEXT');
    // Same 1 MiB Bridge envelope budget as Character; fail before opening a tab.
    if(new TextEncoder().encode(value).length>900000)throw Error('VISION_TEXT_TOO_LONG');
    if(disposed||busy||phase==='opening')throw Error('TRANSFER_ALREADY_IN_PROGRESS');
    if(session?.state==='closed' || tab?.closed)clearConnection();
    if(session?.state==='ready')return sendConnected({text:value,profile});
    if(/android/i.test(navigator.userAgent) && copyVisiblePrompt(value)){
      // Successful synchronous copy: skip the modal entirely.
      return new Promise((resolve,reject)=>launchImage(value,profile,resolve,reject));
    }
    // Browser denied direct copy: keep the selectable, explicitly confirmed
    // dialog instead of opening Image with an unknown clipboard state.
    return openDialog(value,profile);
  };

  window.visionSendToImage.supportedRoutes=['prompt','scene','character','style'];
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
