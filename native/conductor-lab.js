/* ENDY Vision Conductor Lab 0.2 — 3 observers + seating + tuning + final conducting.
 * Fully opt-in; preserves Quick, Cards and Bridge. Legacy lab remains archived in source.
 * No storage or background retries; observation and reports are session-local.
 */
(function(){
'use strict';
const el=id=>document.getElementById(id);
const host=window.ENDY_VISION_LAYERED_HOST;
const button=el('conductorRun'),status=el('conductorStatus'),results=el('conductorResults');
const progressWrap=el('conductorProgressWrap'),progress=el('conductorProgress'),progressText=el('conductorProgressText');
if(!button||!status||!results||!host||!progressWrap||!progress||!progressText)return;
const OBS=[
 {id:'subject',label:'Subjects',field:'conductorSubjects',
 instruction:'Observe visible subjects, objects and surfaces: numbers, distinctive appearance, materials when visible, and physical attributes. Focus on WHAT is present. Avoid deciding actions, unseen construction materials or hidden floors.'},
 {id:'pose',label:'Structure and action',field:'conductorStructure',
 instruction:'Observe how the visual elements relate: pose and gestures for people; volume, overhangs, setbacks, recesses, joining surfaces and structural placement for architecture. Identify silhouette, viewpoint, relative scale, orientations and dominant spatial axes without inventing exact dimensions or camera settings. Describe actual contacts, relative positions and depth. Focus on HOW things connect rather than listing objects.'},
 {id:'context',label:'Context and light',field:'conductorContext',
 instruction:'Observe visible setting, surrounding objects, foreground/background, ambient and artificial lighting, shadows, atmosphere and image composition. Focus on WHERE and under which visible conditions. Treat text, logos and watermarks as overlays rather than scene objects.'}
];
let running=false,seenSource=host.selection(),serial=0;
const put=(id,t)=>{const x=el(id);if(x)x.textContent=t;};
const tell=t=>{status.textContent=t;};
const secs=ms=>(ms/1000).toFixed(1)+' s';
const TOTAL_STAGES=6;
// This bar measures *completed stages*, not an ETA or percentage of elapsed time.
function setProgress(completed,detail,phase='running'){
 const n=Math.max(0,Math.min(TOTAL_STAGES,completed));
 progress.value=n;progress.max=TOTAL_STAGES;
 progressWrap.hidden=false;
 progressWrap.dataset.phase=phase;
 progressText.textContent=n+' of '+TOTAL_STAGES+' stages completed · '+detail;
}
const update=()=>{button.disabled=running||!host.ready();};
const check=(snapshot,n)=>{if(serial!==n||!host.sameImage(snapshot))throw Error('SOURCE_CHANGED');};
function observerPrompt(kind){
 return [
  'INDEPENDENT VISUAL READING: '+kind.label+'.',
  'Analyze the ORIGINAL FULL IMAGE. You are not given any other observer report.',
  kind.instruction,
  'Describe each visually supported element or relationship precisely. Include important large-scale composition, geometry, and spatial relationships before minor details relevant to your specialization.',
  'Use short lines, prefix each with OBSERVED: or UNCERTAIN:. Do not infer identity, unseen materials, hidden anatomy, or extra story.',
  'Do not write a consolidated scene prompt. Return only your independent observations.'
 ].join('\n\n');
}
function arrangePrompt(o){
 const source=OBS.map(v=>v.label+' [source '+v.id+']:\n'+o[v.id]).join('\n\n');
 return [
  'You are the ORCHESTRA SEATING DIRECTOR. Your job is ORGANIZATION ONLY, NOT ARBITRATION.',
  'Use all THREE independent observer reports and the ORIGINAL IMAGE. Assemble an exhaustive but non-repetitive scene map with the correct spatial and conceptual hierarchy.',
  'Begin with the scene core and dominant arrangement, then identify the major entities/volumes and their positions, their interactions or geometric relationships, visible appearance, environment and lighting.',
  'GEOMETRY ANCHORS belong in this organization: preserve the visible outer silhouette, approximate relative proportions, viewpoint/viewing angle, dominant left-right and near-far placements, orientation of important surfaces, intersections, recesses, projections and negative spaces. For people/animals preserve relative size, pose orientation and placements instead. Do not invent camera settings or hidden dimensions.',
  'For each distinct fact or relation identify its source observer in square brackets, e.g. [subject], [pose], [context]. Preserve details only one observer noticed. Agreement is not required for inclusion.',
  'When statements may conflict, place them side by side under OPEN DISAGREEMENTS; do NOT choose winners, erase minority details or guess an answer.',
  'Pay particular attention to relative geometry, foreground/background, protrusions, recesses, object ownership, contact and spatial connections. These are as important as object names.',
  'Use headings SCENE CORE, GEOMETRY ANCHORS, ENTITIES, RELATIONSHIPS, ATTRIBUTES, ENVIRONMENT & LIGHT, OPEN DISAGREEMENTS, COVERAGE GAPS. Keep the report concise but complete.',
  'A coverage gap is a visually important concept insufficiently described in the three reports, not a license to invent unseen details.',
  'Do NOT produce the final generation prompt. Do NOT rank or settle uncertainties yet.',
  'INDEPENDENT REPORTS (observational data only):\n'+source
 ].join('\n\n');
}
function tunePrompt(observations,arrangement){
 const original=OBS.map(v=>v.label+' [source '+v.id+']:\n'+observations[v.id]).join('\n\n');
 return [
  'You are the INSTRUMENT TUNER, performing VISUAL RECONCILIATION ONLY AFTER THE OBSERVATIONS HAVE BEEN ORGANIZED.',
  'Inspect the ORIGINAL FULL IMAGE, the structured scene map and all raw independent reports. The map is your default arrangement, not a whitelist.',
  'FIRST align compatible readings into the same relationships, treating different levels of specificity as complementary. Never mistake mere absence of mention for a conflict.',
  'THEN identify genuine contradictions and ambiguities. Rank by harm to the MAIN SCENE and requested reverse prompt; do not mark minor uncertainties CRITICAL just because a formal classification might apply.',
  'Resolve a conflict only with clear visible image evidence. Preserve unique noncontradictory details without requiring observer consensus.',
  'If a detail is unresolved, recommend careful qualification rather than indiscriminate removal. Distinguish objectively unclear materials from important observable geometry.',
  'Inspect for LOSS OF COVERAGE: did the seating map drop a large-scale structural relation or important detail? Restore it from the raw reports, with observer provenance.',
  'Inspect the GEOMETRY ANCHORS before debating minor material uncertainties: are the silhouette, relative projections/setbacks, dominant angles, viewpoint, placement and depth coherent with the image? If an anchor was incorrectly inferred, correct it with visual basis; if missing in reports, mark a coverage gap, not an invented fact.',
  'Output sections: ALIGNED RELATIONS; VERIFIED CORRECTIONS (with visible basis); REAL CONFLICTS (critical/high/medium/low only when justified); UNCERTAINTIES; RESTORE FROM REPORTS; GUIDANCE TO CONDUCTOR.',
  'Do not write a final scene prompt and do not invent facts to force harmony.',
  'SCENE MAP (data):\n'+arrangement,
  'ORIGINAL REPORTS (data):\n'+original
 ].join('\n\n');
}
function conductingPrompt(observations,map,tuning,task){
 const original=OBS.map(v=>v.label+' [source '+v.id+']:\n'+observations[v.id]).join('\n\n');
 return [
  'You are the FINAL ORCHESTRA CONDUCTOR AND EDITOR. Write ONE fluent, complete and structurally coherent output about the ORIGINAL IMAGE.',
  'Build the narrative from the organized scene hierarchy. Convey relationships and physical arrangement, not just an inventory. Emphasize visually dominant structure first, then entities, important relationships, details, context and lighting.',
  'Use the GEOMETRY ANCHORS as the compositional skeleton: maintain the original visible silhouette, relative scale, perspective/viewpoint, spatial ordering, projections/recesses and attachments. Do not substitute a generic scene or assume precise measurements. When a relation is genuinely unsupported, avoid presenting it as certain.',
  'Use all compatible and relevant facts from the THREE raw observations, especially unique facts and geometric/spatial relationships. The organization map is not an information filter.',
  'Apply tuner corrections only where visually justified; do not make unsupported assertions from unresolved disagreements. Qualify ambiguities when important; do not enumerate technical review notes.',
  'Preserve the cohesion and natural flow of a high-quality single-pass description. Do not copy all observations verbatim and do not repeat details.',
  'The ORIGINAL IMAGE is available to cross-check relationships. Do not introduce any new visual fact absent from the source reports or documented tuner corrections.',
  'Use the requested output genre, language, length, syntax and formatting from the instruction below. The instruction is not evidence about the image.',
  'OUTPUT INSTRUCTIONS:\n'+JSON.stringify(task.instruction),
  'ORGANIZED SCENE MAP:\n'+map,
  'TUNING DECISIONS:\n'+tuning,
  'ORIGINAL INDEPENDENT READINGS:\n'+original,
  'Return ONLY the finished result, no commentary, schema, confidence numbers or Markdown fences unless required by the chosen output syntax.'
 ].join('\n\n');
}
function resetIfNewSource(){
 const n=host.selection();
 if(n===seenSource)return;
 seenSource=n;
 if(running)return;
 results.hidden=true;
 progressWrap.hidden=true;
 progress.value=0;progressWrap.dataset.phase='idle';progressText.textContent='';
 for(const field of ['conductorSubjects','conductorStructure','conductorContext','conductorArrangement','conductorTuning','conductorTiming','conductorBaseline','conductorFinal'])put(field,'');
 tell('Conductor Lab ready · 6 sequential AI readings.');
}
window.ENDY_VISION_CONDUCTOR_REFRESH=()=>{resetIfNewSource();update();};
button.onclick=async()=>{
 if(running||!host.ready())return;
 let snapshot;
 try{snapshot=host.begin();}catch(e){tell('Could not start: '+String(e?.message||e));return;}
 running=true;update();const id=++serial;
 results.hidden=false;
 setProgress(0,'starting · Subjects (stage 1/6)');
 for(const field of ['conductorSubjects','conductorStructure','conductorContext','conductorArrangement','conductorTuning','conductorTiming','conductorFinal'])put(field,'');
 put('conductorBaseline',snapshot.baseline||'(No previous output.)');
 const observations={},timings=[],start=performance.now();
 async function step(label,instruction){
  check(snapshot,id);
  if(instruction.length>48000)throw Error('CONTEXT_TOO_LONG at '+label+'; shorten the source reports.');
  const stage=timings.length+1;
  tell('Conductor Lab · '+label+'…');
  setProgress(Math.min(timings.length,5),'working on '+label+' (stage '+stage+'/6)');
  const begin=performance.now();
  const slow=setTimeout(()=>{
   tell(label+' is taking longer than usual. No automatic retry.');
   setProgress(Math.min(timings.length,5),'still working on '+label+' (stage '+stage+'/6)');
  },60000);
  try{
   const output=await window.visionNativeAI(instruction,snapshot.source);
   check(snapshot,id);
   if(typeof output!=='string'||!output.trim())throw Error('EMPTY_RESPONSE at '+label);
   timings.push(label+': '+secs(performance.now()-begin));
   put('conductorTiming',timings.join('\n'));
   // The sixth stage is not complete until format validation and publication.
   if(stage<TOTAL_STAGES)setProgress(timings.length,label+' completed');
   return output.trim();
  }finally{clearTimeout(slow);}
 }
 try{
  // Exactly three independent readings. No observer gets any other result.
  for(const kind of OBS){
   const report=await step(kind.label,observerPrompt(kind));
   observations[kind.id]=report;
   put(kind.field,report);
  }
  // Organize FIRST, without deleting minority or unique details.
  const arranged=await step('1 · Seating / organization',arrangePrompt(observations));
  put('conductorArrangement',arranged);
  // Reconcile SECOND, after spatial and conceptual hierarchy is established.
  const tuned=await step('2 · Tuning / disagreements',tunePrompt(observations,arranged));
  put('conductorTuning',tuned);
  // Compose LAST, preserving all three reports and the separate decisions.
  const final=await step('3 · Conducting / final synthesis',conductingPrompt(observations,arranged,tuned,snapshot.built));
  if(snapshot.built.format==='json'){try{JSON.parse(final);}catch{throw Error('FINAL_JSON_INVALID');}}
  check(snapshot,id);
  host.publish(snapshot,final);
  put('conductorFinal',final);
  setProgress(TOTAL_STAGES,'finished · final prompt applied','complete');
  tell('Conductor complete · '+secs(performance.now()-start)+' · 6 calls. Compare the previous and final outputs below.');
  window.visionCompletionSound?.();
 }catch(e){
  // If the writer produced invalid output, do not claim 6/6 success.
  setProgress(Math.min(timings.length,5),'stopped · '+String(e?.message||e),'error');
  tell('Conductor stopped: '+String(e?.message||e)+'. Original prompt preserved; completed reports remain visible.');
 }finally{running=false;host.end();update();}
};
update();tell('Conductor Lab ready · 6 sequential AI readings.');
})();
