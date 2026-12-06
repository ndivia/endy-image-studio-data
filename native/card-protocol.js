'use strict';
function createCardProtocol(){
  const natural=text=>({format:"natural",text});
  const blank=()=>({
    subjects:[{id:"subject_01",role:"",position:"",action:"",pose:"",expression:"",
      character:{attributes:{classification:"",bodyProportions:"",additionalBodyProportions:"",faceEyes:"",facialDetails:"",hair:"",surface:"",extensions:"",specialFeatures:""}},
      outfit:{attributes:{description:""}}}],
    scene:{environment:{description:""},composition:{description:""},atmosphere:{description:""},lighting:{description:""},relationships:[],narrative:{description:""}},
    style:{description:""}
  });
  const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
  function shape(v,t,path,canonical){
    if(typeof t==="string"){
      if(canonical&&path.split(".").pop()!=="id"){
        if(!object(v)||v.format!=="natural"||typeof v.text!=="string")throw Error(path+": expected natural-language field");
        if(v.text.length>1000)throw Error(path+": field exceeds 1000 characters; no text was truncated");
      }else if(typeof v!=="string"||v.length>1000)throw Error(path+": expected string of at most 1000 characters");
      return;
    }
    if(Array.isArray(t)){
      if(!Array.isArray(v))throw Error(path+": expected array");
      v.forEach((item,i)=>shape(item,t.length?t[0]:"",path+"."+i,canonical));return;
    }
    if(!object(v))throw Error(path+": expected object");
    for(const k of Object.keys(t)){
      if(!Object.prototype.hasOwnProperty.call(v,k))throw Error(path+"."+k+": missing field");
      shape(v[k],t[k],path+"."+k,canonical);
    }
    if(!canonical)for(const k of Object.keys(v))if(!Object.prototype.hasOwnProperty.call(t,k))throw Error(path+"."+k+": unexpected field");
  }
  function ids(subjects){
    const used=new Set();
    for(const s of subjects){
      if(!/^subject_[0-9]{2,}$/.test(s.id)||used.has(s.id))throw Error("Invalid or duplicate subject ID: "+s.id);
      used.add(s.id);
    }
  }
  function parse(raw){
    let s=raw.trim();
    const fenced=s.match(/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```$/i);
    if(fenced)s=fenced[1];
    return JSON.parse(s);
  }
  function wrap(v,path=""){
    if(typeof v==="string")return path.split(".").pop()==="id"?v:natural(v);
    if(Array.isArray(v))return v.map((x,i)=>wrap(x,path+"."+i));
    return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,wrap(x,path+"."+k)]));
  }
  function normalize(raw){
    const data=parse(raw);
    shape(data,blank(),"card",false);ids(data.subjects);
    const card={schemaVersion:1,protocolVersion:"1.0",...wrap(data),additionalText:"",output:{syntax:"natural",density:"standard"}};
    for(const s of card.subjects){s.character.referenceId="";s.outfit.family=""}
    card.scene.family="";
    validate(card);
    return card;
  }
  function validate(card){
    if(!object(card)||card.schemaVersion!==1||card.protocolVersion!=="1.0")throw Error("Expected ENDY Card Protocol 1.0");
    shape(card,blank(),"card",true);ids(card.subjects);
    if(typeof card.additionalText!=="string"||!object(card.output)||typeof card.output.syntax!=="string"||typeof card.output.density!=="string"||typeof card.scene.family!=="string")throw Error("Missing or invalid universal Card metadata");
    for(const s of card.subjects)if(typeof s.character.referenceId!=="string"||typeof s.outfit.family!=="string")throw Error("Missing subject metadata");
    return card;
  }
  function instruction(length){
    const levels={short:"Essential distinctive features only; omit minor details.",medium:"Balanced detail for each relevant category; preserve complete phrases.",long:"Thorough visible details across all relevant categories.",verylong:"Maximum useful visible detail across all categories, including secondary features, while keeping the JSON complete."};
    return [
      "Analyze the supplied image as a visual asset extraction task. Output ONLY a complete JSON object in English, with exactly the structure and keys below. The example contains one subject; repeat its complete object with unique sequential IDs subject_01, subject_02, etc. when distinguishable subjects are visible. For a landscape or scene without subjects use subjects: [].",
      "Each descriptive value must be a natural-language string containing complete descriptive phrases or sentences. Preserve the relationships between every adjective, material, color, anatomical feature, garment, object and its owner. Never convert to Booru tags, split coordinated descriptions into isolated tokens, or match a library. Keep cross-attribute phrases together in the most relevant field rather than duplicating or dismantling them.",
      "Describe only observable visual evidence. Do not invent identity, exact age, ethnicity, concealed anatomy, materials you cannot distinguish, backstory, camera specifications, or offscreen details. Use an empty string for absent or unobservable fields; use [] for no visible inter-subject relationships. Include all fields even when empty. Separate subjects by visible spatial position. Do not invent subjects in scenery; incidental scenery objects belong in environment. Put hair color, roots, length, texture, strands, and hairstyle together in hair. Put clothing and accessories together in outfit.attributes.description, maintaining the association of each detail to its garment. Include pose and expression separately, physical appearance in character, physical lighting in scene.lighting, artistic rendering in style. No exact camera or artist attribution guesses.",
      "Detail level: "+(levels[length]||levels.medium)+" Each string must be at most 1000 characters. Prioritize a COMPLETE valid JSON response over verbosity. No markdown, commentary, comments, or trailing commas. The following is a shape example, not visual content: ",
      JSON.stringify(blank())
    ].join("\n\n");
  }
  return {blank,normalize,validate,instruction};
}
(function installCardMode(){
  const protocol=createCardProtocol();
  const field=id=>document.getElementById(id);
  const preset=field("preset"), length=field("length"), out=field("out");
  if(!preset||!length||!out||typeof window.buildVisionInstruction!=="function")throw Error("Classic Vision UI unavailable");
  const modeLabel=document.createElement("label");modeLabel.textContent="Output mode";
  const mode=document.createElement("select");mode.id="cardOutputMode";
  mode.append(new Option("Classic analysis / reverse prompt","classic"),new Option("ENDY Card Protocol 1.0 · experimental","card"));
  modeLabel.append(mode);preset.closest("label").before(modeLabel);
  const note=document.createElement("p");note.className="muted";note.textContent="Experimental: natural-language creative assets. No tag matching. Invalid or incomplete Cards cannot be exported.";modeLabel.after(note);
  const exportButton=document.createElement("button");exportButton.textContent="Export ENDY Card";exportButton.disabled=true;field("copy").parentElement.append(exportButton);
  const rawDetails=document.createElement("details"), summary=document.createElement("summary"), raw=document.createElement("textarea");
  summary.textContent="Raw model response (Card diagnostics)";raw.rows=8;raw.readOnly=true;raw.setAttribute("aria-label","Raw Card model response");rawDetails.append(summary,raw);field("warning").after(rawDetails);
  const version=document.querySelector("header h1 small");if(version)version.textContent="v0.3 · Card Lab 0.1";
  const originalBuild=window.buildVisionInstruction, originalOutput=window.visionOutput;
  const classicFields=["preset","existing","syntax","customSyntax","shaping","custom"];
  const controls=classicFields.map(id=>field(id).closest("label"));
  const advanced=field("advancedList").closest("details");
  let savedDisplays=null,lastFormat=null;
  function showMode(){
    const card=mode.value==="card";
    if(card&&!savedDisplays){
      savedDisplays=[...controls,advanced].map(x=>[x,x.style.display]);
      for(const [x] of savedDisplays)x.style.display="none";
    }else if(!card&&savedDisplays){
      for(const [x,display] of savedDisplays)x.style.display=display;
      savedDisplays=null;
    }
    note.hidden=!card;rawDetails.hidden=lastFormat!=="card";
  }
  mode.onchange=showMode;showMode();
  window.buildVisionInstruction=()=>{
    if(mode.value!=="card")return originalBuild();
    if(!window.visionConfigReady)throw Error("Configuration not ready");
    return {instruction:protocol.instruction(length.value),format:"card"};
  };
  function validateEdited(){
    try{
      protocol.validate(JSON.parse(out.value));
      exportButton.disabled=false;field("warning").textContent="";
    }catch(e){exportButton.disabled=true;field("warning").textContent="Card not exportable: "+e.message;}
  }
  window.visionOutput=(value,format)=>{
    if(!value.trim()){
      lastFormat=null;raw.value="";exportButton.disabled=true;rawDetails.hidden=true;return originalOutput(value,"custom");
    }
    if(format==="card"){
      lastFormat="card";raw.value=value;rawDetails.hidden=false;
      try{
        out.value=JSON.stringify(protocol.normalize(value),null,2);
        originalOutput(out.value,"custom");validateEdited();
      }catch(e){
        originalOutput(value,"custom");exportButton.disabled=true;
        field("warning").textContent="Card extraction failed: "+e.message+". Raw response retained; do not import.";
      }
      return;
    }
    if(format==="custom"&&lastFormat==="card"){
      originalOutput(value,"custom");validateEdited();return;
    }
    lastFormat=null;raw.value="";rawDetails.hidden=true;exportButton.disabled=true;return originalOutput(value,format);
  };
  exportButton.onclick=()=>{
    try{
      const data=protocol.validate(JSON.parse(out.value));
      const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+"\n"],{type:"application/json"}));
      const a=document.createElement("a");a.href=url;a.download="endy-card.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    }catch(e){field("warning").textContent="Export refused: "+e.message;exportButton.disabled=true;}
  };
})();
