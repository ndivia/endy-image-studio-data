'use strict';
window.visionConfigReady=false;
const configBase=new URL('.',document.currentScript?.src||location.href);
let config;
const field=id=>document.getElementById(id);
const selected=(items,id)=>items.find(item=>item.id===id);
// Only enum preferences; never store the source image, output or free text.
const VISION_PREFS_KEY='endy.vision.dropdown-preferences.v1';
const VISION_PREF_FIELDS=['preset','length','syntax','shaping'];
function readVisionPreferences(){
  try{
    const value=JSON.parse(window.localStorage.getItem(VISION_PREFS_KEY)||'{}');
    if(!value||typeof value!=='object'||Array.isArray(value))return {};
    return Object.fromEntries(VISION_PREF_FIELDS.filter(id=>typeof value[id]==='string').map(id=>[id,value[id]]));
  }catch{return {};}
}
function saveVisionPreference(id,items){
  if(!VISION_PREF_FIELDS.includes(id))return;
  const value=field(id).value;
  if(!selected(items,value))return;
  try{
    const preferences=readVisionPreferences();
    preferences[id]=value;
    window.localStorage.setItem(VISION_PREFS_KEY,JSON.stringify(preferences));
    field('configStatus').textContent='';
  }catch{
    field('configStatus').textContent='Menu settings could not be saved in this browser.';
  }
}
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
  window.visionRefreshSendControls?.();
}
window.buildVisionInstruction=()=>{
  if(!window.visionConfigReady)throw Error('Configurazione non disponibile.');
  const task=selected(config.presets,field('preset').value);
  const syntax=selected(config.syntax,field('syntax').value);
  const length=selected(config.options.lengths,field('length').value);
  const shaping=selected(config.options.shaping,field('shaping').value);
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
window.visionOutput=(value,format,markPreset=true)=>{
  const has=!!value.trim();
  if(markPreset||!has)window.visionOutputPreset=has?field('preset').value:null;
  window.visionRefreshSendControls?.();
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
field('out').addEventListener('input',()=>window.visionOutput(field('out').value,'custom',false));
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
async function loadConfig(){
  const load=async path=>{
    const r=await fetch(new URL(path+'?v=037',configBase),{cache:'no-cache'});
    if(!r.ok)throw Error(path+': HTTP '+r.status);
    return r.json();
  };
  const [presets,syntax,options]=await Promise.all(['presets.json','syntax.json','options.json'].map(load));
  const groups=[presets,syntax,options.lengths,options.shaping,options.advanced];
  if(groups.some(group=>!Array.isArray(group)||!group.length||group.some(item=>typeof item.id!=='string'||typeof item.label!=='string'||typeof item.instruction!=='string')||new Set(group.map(item=>item.id)).size!==group.length))throw Error('Configurazione JSON non valida.');
  config={presets,syntax,options};
  const preferences=readVisionPreferences();
  for(const [id,items,fallback] of [['preset',presets,'prompt'],['syntax',syntax,'natural'],['length',options.lengths,'medium'],['shaping',options.shaping,'none']]){
    populate(id,items,selected(items,preferences[id])?preferences[id]:fallback);
    field(id).addEventListener('change',()=>saveVisionPreference(id,items));
  }
  // Restore all original Furry Generator visual controls, not only the four
  // kept by the old visible 3×3 Focus UI.
  const ADVANCED_PREFS_KEY='endy.vision.advanced-checkboxes.v1';
  let savedAdvanced=[];
  try{
    const parsed=JSON.parse(window.localStorage.getItem(ADVANCED_PREFS_KEY)||'[]');
    if(Array.isArray(parsed))savedAdvanced=parsed.filter(v=>typeof v==='string');
  }catch{}
  const nodes=options.advanced.map(item=>{
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.value=item.id;
    input.checked=savedAdvanced.includes(item.id);
    input.addEventListener('change',()=>{
      try{
        const chosen=[...field('advancedList').querySelectorAll('input:checked')].map(e=>e.value);
        window.localStorage.setItem(ADVANCED_PREFS_KEY,JSON.stringify(chosen));
      }catch{}
    });
    label.append(input,document.createTextNode(item.label));return label;
  });
  field('advancedList').replaceChildren(...nodes);
  syncPreset();window.visionConfigReady=true;field('configStatus').textContent='';refresh();
}
loadConfig().catch(e=>{field('configStatus').textContent='Configuration error: '+e.message;const panel=field('visionSettings');if(panel)panel.open=true;refresh();});
