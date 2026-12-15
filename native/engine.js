'use strict';
const $=id=>document.getElementById(id);
let image=null, previewUrl='', busy=false, loading=false, imageSelection=0;
function log(message){$('log').textContent+=new Date().toLocaleTimeString()+' '+message+'\n';}
function status(message){$('status').textContent=message;log(message);}
function refresh(){
  $('analyze').disabled=!image||busy||loading||!window.visionConfigReady||typeof window.visionNativeAI!=='function';
  for(const id of ['file','fileAny','browseFiles','browsePhotos'])$(id).disabled=busy;
  $('analyze').textContent=busy?'Analyzing…':loading?'Loading image…':'Analyze image';
}
// Read selected bytes into browser-owned memory. No recompression or resizing.
const IMAGE_LIMIT=10*1024*1024;
const IMAGE_TIMEOUT=15000;
function imageStatus(message){$('imageStatus').textContent=message;status(message);}
function readImageFile(blob,method){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    const finish=(ok,value)=>{clearTimeout(timer);reader.onload=reader.onerror=reader.onabort=null;ok?resolve(value):reject(value);};
    const timer=setTimeout(()=>{finish(false,Error('File read timed out.'));try{reader.abort();}catch{}},IMAGE_TIMEOUT);
    reader.onload=()=>finish(true,reader.result);
    reader.onerror=()=>finish(false,Error(reader.error?.name||'File read failed.'));
    reader.onabort=()=>finish(false,Error('File read aborted.'));
    try{reader[method](blob);}catch(e){finish(false,e);}
  });
}
function detectImageType(buffer){
  const b=new Uint8Array(buffer);
  if(b.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'image/png';
  if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
  if(b.length>=12&&b[0]===82&&b[1]===73&&b[2]===70&&b[3]===70&&b[8]===87&&b[9]===69&&b[10]===66&&b[11]===80)return 'image/webp';
  return '';
}
function loadPreview(src){
  return new Promise((resolve,reject)=>{
    const candidate=new Image();
    const finish=(ok,message)=>{
      clearTimeout(timer);candidate.onload=candidate.onerror=null;
      if(ok)resolve(candidate);
      else{candidate.removeAttribute('src');reject(Error(message));}
    };
    const timer=setTimeout(()=>finish(false,'Preview decode timed out.'),IMAGE_TIMEOUT);
    candidate.onload=()=>finish(candidate.naturalWidth>0&&candidate.naturalHeight>0,'Image has no usable dimensions.');
    candidate.onerror=()=>finish(false,'Browser could not decode preview.');
    candidate.src=src;
  });
}
async function selectImage(f,origin='other'){
  if(busy)return;
  const selection=++imageSelection;
  image=null;loading=!!f;
  if(previewUrl)URL.revokeObjectURL(previewUrl);
  previewUrl='';$('preview').hidden=true;$('preview').removeAttribute('src');
  refresh();
  if(!f){imageStatus('');return;}
  let candidateUrl='';
  try{
    if(!f.size||f.size>IMAGE_LIMIT)throw Error('Unsupported file size (max 10 MiB).');
    imageStatus('Reading image…');
    log('Image selected ('+origin+'): '+f.size+' bytes; reported MIME: '+(f.type||'(empty)'));
    let bytes;
    try{bytes=await readImageFile(f,'readAsArrayBuffer');}
    catch(e){
      if(selection!==imageSelection)return;
      log('FileReader failed: '+String(e.message||e)+'. Trying Blob.arrayBuffer.');
      let timer;
      try{
        if(typeof f.arrayBuffer!=='function')throw e;
        bytes=await Promise.race([f.arrayBuffer(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('File read timed out.')),IMAGE_TIMEOUT);})]);
      }catch(err){
        log('File read failed: '+String(err.name||'Error')+': '+String(err.message||err));
        throw Error(origin==='files'
          ?'Cannot read this file. Save it locally and select it again using Browse files.'
          :'Cannot read this file. Try Browse files instead of the photo picker.');
      }finally{clearTimeout(timer);}
    }
    if(selection!==imageSelection)return;
    if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==f.size)throw Error('Incomplete file read. Save the image locally and select it again.');
    const mime=detectImageType(bytes);
    if(!mime)throw Error('Unsupported image content. Use PNG, JPEG or WebP.');
    const ext={'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp'}[mime];
    const name=String(f.name||'image').replace(/\.[^.]+$/,'')+ext;
    const source=new File([bytes],name,{type:mime,lastModified:f.lastModified||Date.now()});
    log('Image bytes read: '+bytes.byteLength+'; detected MIME: '+mime+'; original bytes preserved.');
    let candidate,method='blob URL';
    try{
      candidateUrl=URL.createObjectURL(source);
      candidate=await loadPreview(candidateUrl);
    }catch(e){
      if(candidateUrl){URL.revokeObjectURL(candidateUrl);candidateUrl='';}
      if(selection!==imageSelection)return;
      log('Blob preview failed: '+String(e.message||e)+'. Trying data URL.');
      method='data URL';
      const dataUrl=await readImageFile(source,'readAsDataURL');
      if(selection!==imageSelection)return;
      candidate=await loadPreview(dataUrl);
    }
    if(selection!==imageSelection)return;
    candidate.id='preview';candidate.alt='Source image preview';
    $('preview').replaceWith(candidate);
    previewUrl=candidateUrl;candidateUrl='';
    image=source;
    imageStatus('Image ready: '+candidate.naturalWidth+' × '+candidate.naturalHeight+' · '+mime.replace('image/','').toUpperCase()+' · '+(source.size/1024).toFixed(0)+' KiB.');
    log('Preview decoded via '+method+'.');
  }catch(e){
    if(selection===imageSelection)imageStatus('Image loading failed: '+String(e.message||e));
  }finally{
    if(candidateUrl)URL.revokeObjectURL(candidateUrl);
    if(selection===imageSelection){loading=false;refresh();}
  }
}
for(const [inputId,buttonId,origin] of [['fileAny','browseFiles','files'],['file','browsePhotos','photos']]){
  const input=$(inputId),button=$(buttonId);
  button.onclick=()=>{if(!busy)input.click();};
  input.onchange=()=>{
    const selectedFile=input.files[0];
    if(!selectedFile)return; // Cancelling a picker must not clear the current image.
    selectImage(selectedFile,origin).finally(()=>{if(input.files[0]===selectedFile)input.value='';});
  };
}
$('analyze').onclick=async()=>{
  if(busy||loading||!image||!window.visionConfigReady)return;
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
    $('out').value=text;window.visionOutput(text,built.format);
    status('Analysis complete ('+((performance.now()-start)/1000).toFixed(1)+' s).');
  }catch(e){status('Analysis failed: '+String(e.message||e));}
  finally{clearTimeout(timer);busy=false;refresh();}
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('out').value);status('Copied.');}
  catch{$('out').focus();$('out').select();status('Text selected. Press Ctrl+C to copy.');}
};
refresh();
