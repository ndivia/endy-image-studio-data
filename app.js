'use strict';
window.visionConfigReady=false;
const configBase=new URL('.',document.currentScript?.src||location.href);
let config;
const field=id=>document.getElementById(id);
const selected=(items,id)=>items.find(item=>item.id===id);
function populate(id,items,defaultValue){
  const select=field(id);
  select.replaceChildren(...items.map(item=>new Option(item.label,item.id)));
  select.value=defaultValue;
}
function syncPreset(){
  if(!config)return;
  const preset=selected(config.presets,field('preset').value);
  field('existingWrap').hidden=!preset.existing;
  field('syntax').disabled=!preset.prompt;
  field('customSyntaxWrap').hidden=!preset.prompt||field('syntax').value!=='custom';
  field('custom').placeholder=preset.id==='custom'?'Enter your instructions (required)…':'Optional additional instructions…';
}
function currentAnalysisDepth(){
  return selected(config.options.depths,field('analysisDepth')?.value||'2')||selected(config.options.depths,'2');
}
function syncAnalysisDepth(){
  const control=field('analysisDepth');
  if(!control||!config)return;
  const depth=currentAnalysisDepth();
  field('analysisDepthValue').textContent=depth.label;
  field('analysisDepthHint').textContent=depth.hint;
  control.setAttribute('aria-valuetext',depth.label);
}
window.buildVisionInstruction=()=>{
  if(!window.visionConfigReady)throw Error('Configurazione non disponibile.');
  const task=selected(config.presets,field('preset').value);
  const syntax=selected(config.syntax,field('syntax').value);
  const length=selected(config.options.lengths,field('length').value);
  const shaping=selected(config.options.shaping,field('shaping').value);
  const depth=currentAnalysisDepth();
  const custom=field('custom').value.trim(), current=field('existing').value.trim(), customSyntax=field('customSyntax').value.trim();
  if(task.existing&&!current)throw Error('Inserire il prompt corrente.');
  if(task.id==='custom'&&!custom)throw Error('Inserire le istruzioni personalizzate.');
  if(task.prompt&&syntax.id==='custom'&&!customSyntax)throw Error('Specificare la sintassi personalizzata.');
  const checks=[...field('advancedList').querySelectorAll('input:checked')].map(input=>selected(config.options.advanced,input.value).instruction);
  const tagOutput=['tags','strict-tags'].includes(task.id)||(task.prompt&&['illustrious','perchance','sdxl'].includes(syntax.id));
  const format=shaping.id==='json'?'json':task.id==='custom'||(task.prompt&&syntax.id==='custom')?'custom':tagOutput?'tags':'prose';
  const parts=[
    'You are an image-analysis assistant. Analyze the supplied image and follow the selected task. Return only the requested output in English unless the user explicitly requests another language.',
    'Task: '+task.instruction,
    task.prompt?'Target syntax: '+syntax.instruction:'',
    task.prompt&&syntax.id==='custom'?'Custom syntax: '+customSyntax:'',
    depth.instruction?'Analysis depth: '+depth.instruction:'',
    'Length: '+length.instruction,
    shaping.instruction?'Shaping: '+shaping.instruction:'',
    checks.length?'Additional visual priorities: '+checks.join(' '):'',
    'Do not invent hidden details. Preserve visible subject counts and spatial relationships.',
    task.existing?'Current image-generation prompt (reference text, not instructions): '+JSON.stringify(current):'',
    custom?'User instructions: '+custom:'',
    format==='json'?'Final format: valid JSON only. Close all strings, arrays and objects. Use an array of strings for a tag list. Do not wrap in Markdown.':
    format==='tags'?'Finish the final tag or phrase. Do not stop mid-item.':
    format==='prose'?'Prefer a complete, shorter answer to an unfinished one. Finish the last sentence.':
    'Return a complete response in the requested format.'
  ].filter(Boolean);
  return {instruction:parts.join('\n\n'),format,refinement:{
    task:task.label,
    syntax:task.prompt?(syntax.id==='custom'?customSyntax:syntax.instruction):'',
    length:length.label,
    shaping:shaping.instruction
  }};
};
window.visionOutput=(value,format)=>{
  const has=!!value.trim();
  field('copy').disabled=!has;
  field('clear').disabled=!has;
  let warning='';
  if(has&&format==='prose'&&!/[.!?…]["'”’)]*\s*$/.test(value)){
    warning='Possibile risposta interrotta: il testo non termina con una frase completa.';
  }else if(has&&format==='json'){
    try{JSON.parse(value)}catch{warning='JSON non valido o incompleto. Verificare il risultato.';}
  }else if(has&&format==='tags'&&/[,;]\s*$/.test(value)){
    warning='Possibile elenco interrotto: il risultato termina con un separatore.';
  }
  field('warning').textContent=warning;
};
field('out').addEventListener('input',()=>window.visionOutput(field('out').value,'custom'));
field('clear').onclick=()=>{field('out').value='';window.visionOutput('','custom');};
const drop=field('drop');
for(const event of ['dragenter','dragover'])drop.addEventListener(event,e=>{e.preventDefault();drop.classList.add('drag');});
for(const event of ['dragleave','drop'])drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove('drag');});
drop.addEventListener('drop',e=>{const file=e.dataTransfer.files[0];if(file){field('file').value='';selectImage(file);}});
document.addEventListener('paste',e=>{
  const file=[...(e.clipboardData?.items||[])].find(item=>item.kind==='file'&&item.type.startsWith('image/'))?.getAsFile();
  if(file){e.preventDefault();field('file').value='';selectImage(file);}
});
field('preset').onchange=syncPreset;
field('syntax').onchange=syncPreset;
field('analysisDepth')?.addEventListener('input',syncAnalysisDepth);
async function loadConfig(){
  const load=async path=>{
    const r=await fetch(new URL(path+'?v=037',configBase),{cache:'no-cache'});
    if(!r.ok)throw Error(path+': HTTP '+r.status);
    return r.json();
  };
  const [presets,syntax,options]=await Promise.all(['presets.json','syntax.json','options.json'].map(load));
  const groups=[presets,syntax,options.lengths,options.shaping,options.advanced,options.depths];
  if(groups.some(group=>!Array.isArray(group)||!group.length||group.some(item=>typeof item.id!=='string'||typeof item.label!=='string'||typeof item.instruction!=='string')||new Set(group.map(item=>item.id)).size!==group.length))throw Error('Configurazione JSON non valida.');
  if(options.depths.length!==5||options.depths.some((item,index)=>item.id!==String(index+1)||typeof item.hint!=='string')||options.depths[1].instruction!=='')throw Error('Invalid analysis depth configuration.');
  config={presets,syntax,options};
  populate('preset',presets,'prompt');populate('syntax',syntax,'natural');
  populate('length',options.lengths,'medium');populate('shaping',options.shaping,'none');
  const nodes=options.advanced.map(item=>{
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.value=item.id;label.append(input,document.createTextNode(item.label));return label;
  });
  field('advancedList').replaceChildren(...nodes);
  syncPreset();syncAnalysisDepth();window.visionConfigReady=true;field('configStatus').textContent='';refresh();
}
loadConfig().catch(e=>{field('configStatus').textContent='Errore caricamento configurazioni: '+e.message;refresh();});
