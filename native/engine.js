'use strict';
const $=id=>document.getElementById(id);
let image=null, previewUrl='', busy=false;
function log(message){$('log').textContent+=new Date().toLocaleTimeString()+' '+message+'\n';}
function status(message){$('status').textContent=message;log(message);}
function refresh(){
  $('analyze').disabled=!image||busy||!window.visionConfigReady||typeof window.visionNativeAI!=='function';
  $('file').disabled=busy;
  $('analyze').textContent=busy?'Analyzing…':'Analyze image';
}
function selectImage(f){
  if(busy)return;
  image=null;
  if(previewUrl)URL.revokeObjectURL(previewUrl);
  previewUrl='';$('preview').hidden=true;$('preview').removeAttribute('src');
  if(f){
    if(!['image/png','image/jpeg','image/webp'].includes(f.type)||!f.size||f.size>10*1024*1024)status('Unsupported image type or size (max 10 MiB).');
    else{image=f;previewUrl=URL.createObjectURL(f);$('preview').src=previewUrl;$('preview').hidden=false;status('Image ready.');}
  }
  refresh();
}
$('file').onchange=()=>selectImage($('file').files[0]);
$('analyze').onclick=async()=>{
  if(busy||!image||!window.visionConfigReady)return;
  let built;
  try{
    built=window.buildVisionInstruction();
    if(!built.instruction.trim()||built.instruction.length>10000)throw Error('Instruction must contain 1–10000 characters.');
  }catch(e){status(e.message);return;}
  const source=image, start=performance.now();
  busy=true;refresh();status('Analyzing image…');
  const timer=setTimeout(()=>status('Analysis is taking longer than expected. Do not retry while it is running. If necessary, reload this page.'),180000);
  try{
    const text=await window.visionNativeAI(built.instruction,source);
    if(typeof text!=='string'||!text.trim())throw Error('Empty AI response.');
    $('out').value=text;window.visionOutput(text,built.format==='custom'?'classic-custom':built.format);
    status('Analysis complete ('+((performance.now()-start)/1000).toFixed(1)+' s).');
  }catch(e){status('Analysis failed: '+String(e.message||e));}
  finally{clearTimeout(timer);busy=false;refresh();}
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('out').value);status('Copied.');}
  catch{$('out').focus();$('out').select();status('Text selected. Press Ctrl+C to copy.');}
};
refresh();
