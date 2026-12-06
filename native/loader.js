(async function(){
  'use strict';
  const target=document.getElementById('visionRoot');
  if(!target)return;
  try{
    if(typeof window.visionNativeAI!=='function')throw Error('Native AI adapter missing.');
    const base=new URL('../',document.currentScript.src);
    const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('style.css?v=030',base).href;
    const cssReady=new Promise((resolve,reject)=>{css.onload=resolve;css.onerror=()=>reject(Error('Cannot load stylesheet.'));});
    document.head.appendChild(css);
    const response=await fetch(new URL('native/interface.html?v=030',base),{cache:'no-cache'});
    if(!response.ok)throw Error('Cannot load interface: HTTP '+response.status);
    const markup=await response.text();
    await cssReady;
    target.innerHTML=markup;
    const script=path=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL(path,base).href;s.onload=resolve;s.onerror=()=>reject(Error('Cannot load '+path));document.head.appendChild(s);});
    await script('native/engine.js?v=030');
    await script('app.js?v=030');
    await script('native/card-protocol.js?v=card01');
  }catch(e){target.textContent='Unable to start Vision Studio: '+String(e.message||e);}
})();
