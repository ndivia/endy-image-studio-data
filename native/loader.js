(async function(){
  'use strict';
  const target=document.getElementById('visionRoot');
  if(!target)return;
  try{
    if(typeof window.visionNativeAI!=='function')throw Error('Native AI adapter missing.');
    const base=new URL('../',document.currentScript.src);
    const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('style.css?v=082',base).href;
    const cssReady=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=()=>reject(Error('Cannot load stylesheet.'));});
    document.head.appendChild(css);
    const response=await fetch(new URL('native/interface.html?v=082',base),{cache:'no-cache'});
    if(!response.ok)throw Error('Cannot load interface: HTTP '+response.status);
    const markup=await response.text();
    await cssReady;
    target.innerHTML=markup;
    const script=path=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL(path,base).href;s.onload=resolve;s.onerror=()=>reject(Error('Cannot load '+path));document.head.appendChild(s);});
    await script('native/host-navigation.js?v=079');
    await script('native/engine.js?v=075');
    await script('app.js?v=073');
    await script('native/completion-sound.js?v=071');
    await script('native/conductor-lab.js?v=070');
    await script('native/brush-selection.js?v=077');
    await script('native/assistant-bridge.js?v=082');
    // Image's embedded popup defines visionSendToImage itself. Only standalone
    // Vision loads the independent-tab adapter, preserving the existing popup.
    if(typeof window.visionSendToImage!=='function'){
      const s=document.createElement('script');s.type='module';
      s.src=new URL('native/standalone-tabs.mjs?v=075',base).href;
      s.onerror=()=>{const note=document.getElementById('sendStatus');if(note)note.textContent='Standalone Bridge unavailable. Use Copy.';};
      document.head.appendChild(s);
    }
  }catch(e){target.textContent='Unable to start Vision: '+String(e.message||e);}
})();
