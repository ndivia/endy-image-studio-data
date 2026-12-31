/* ENDY Vision 0.7.8 — public Vision's Image icon returns to its Image host
 * only when an authenticated host_ack has been received.
 * No global navigation interception, AI, Bridge or UI layout changes.
 */
(function(){
  'use strict';
  const ns='endy-studio-vision/1';
  const imageLink=document.getElementById('visionImageNav');
  if(!imageLink)return;
  let imageHostOrigin=null;
  Object.defineProperty(window,'endyVisionGetImageHostOrigin',{value:()=>imageHostOrigin,configurable:true});

  function trustedPerchanceOrigin(origin){
    try{
      const url=new URL(origin);
      return url.protocol==='https:' &&
        (url.hostname==='perchance.org'||url.hostname.endsWith('.perchance.org'));
    }catch{return false;}
  }

  window.addEventListener('message',event=>{
    if(event.source!==window.parent||!trustedPerchanceOrigin(event.origin))return;
    const message=event.data;
    if(!message||typeof message!=='object'||
       message.ns!==ns||message.type!=='host_ack'||message.studio!=='image')return;
    imageHostOrigin=event.origin;
    window.dispatchEvent(new Event('endy-vision-image-host-ack'));
    imageLink.title='Return to Image';
    imageLink.setAttribute('aria-label','Return to Image (close Vision overlay)');
  });

  imageLink.addEventListener('click',event=>{
    // Without an explicit host_ack, keep the normal Image link intact.
    if(!imageHostOrigin)return;
    event.preventDefault();
    window.parent.postMessage({ns,type:'close'},imageHostOrigin);
  });

  // Hello intentionally includes no creative text, tokens or user data.
  if(window.parent!==window)window.parent.postMessage({ns,type:'hello'},'*');
})();