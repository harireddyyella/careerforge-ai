import {blank,example,normalize,analyze,assist} from './engine.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const storageKey='careerforge.v1';
const styles=['classic','modern','minimal'],colors=['#21354c','#126a65','#3158a3','#333333'];
let resume={...example},template='classic',color=colors[0],cover='',timer;
let stored=false;
try{const raw=localStorage.getItem(storageKey);if(raw){const data=JSON.parse(raw);resume=normalize(data.resume);template=styles.includes(data.template)?data.template:'classic';color=colors.includes(data.color)?data.color:colors[0];cover=typeof data.cover==='string'?data.cover:'';stored=true;}}catch{}
function toast(msg){const node=$('#toast');node.textContent=msg;node.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>node.classList.remove('visible'),4200);}
function element(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({resume,template,color,cover}));$('#save-status').textContent='✓ Draft saved locally';}catch{$('#save-status').textContent='Draft not saved — storage unavailable';}}
function section(paper,title,body,lines=false){if(!body.trim())return;const s=element('section');s.append(element('h3',title));if(lines){for(const line of body.split('\n')){if(!line.trim()){s.append(element('div',undefined,'line-gap'));continue;}const isBullet=/^[-•]\s*/.test(line);s.append(element('div',isBullet?'• '+line.replace(/^[-•]\s*/, ''):line,'resume-line'+(isBullet?' bullet':'')));}}else s.append(element('p',body));paper.append(s);}
function render(){
  const paper=$('#paper');paper.className='paper '+template;paper.style.setProperty('--accent',color);paper.replaceChildren();
  const header=element('header',undefined,'resume-head');
  header.append(element('h2',resume.name.trim()||'Your Name'),element('p',resume.role.trim()||'Your target role','role'));
  const contact=element('div',undefined,'contact');
  for(const item of [resume.email,resume.phone,resume.location,resume.links].filter(x=>x.trim()))contact.append(element('span',item));
  header.append(contact);paper.append(header);
  section(paper,'Professional Summary',resume.summary);
  section(paper,'Skills',resume.skills);
  section(paper,'Experience',resume.experience,true);
  section(paper,'Projects',resume.projects,true);
  section(paper,'Education',resume.education,true);
  section(paper,'Certifications',resume.certifications,true);
  if(![resume.summary,resume.skills,resume.experience,resume.projects,resume.education,resume.certifications].some(x=>x.trim()))paper.append(element('div','Your resume content will appear here as you fill in the editor.','empty-preview'));
  $('#template-label').textContent=template[0].toUpperCase()+template.slice(1)+' · A4';
  const result=analyze(resume);
  $('#score-value').textContent=result.score;
  $('#score-ring').style.setProperty('--score',result.score+'%');
  $('#score-label').textContent=result.score>=90?'Core details complete':result.score>=60?'Good progress':'Add more details';
  $('#checklist').replaceChildren(...result.checks.map(c=>{const row=element('div',undefined,'check-row');row.append(element('span',c.ok?'✓':'–','check-icon'+(c.ok?' ok':'')),element('span',c.label));return row;}));
  const kw=$('#keyword-result');kw.replaceChildren();
  if(result.match===null){kw.append(element('p','Add job requirements to see an illustrative keyword match.','help'));}
  else{
    kw.append(element('p',result.match+'% keyword overlap','keyword-heading'),element('p','Keyword overlap is not an ATS score. Only add terms that accurately describe your skills.','help'));
    for(const [title,items,matched] of [['Found in resume',result.matched,true],['Not found',result.missing,false]]){
      kw.append(element('strong',title));const list=element('div',undefined,'chips');for(const t of items)list.append(element('span',t,'chip'+(matched?' match':'')));if(!items.length)list.append(element('small','None'));kw.append(list);
    }
  }
  for(const b of $$('[data-template]'))b.setAttribute('aria-pressed',b.dataset.template===template);
  for(const b of $$('[data-color]'))b.setAttribute('aria-pressed',b.dataset.color===color);
}
function populate(){for(const input of $$('[data-field]'))input.value=resume[input.dataset.field]||'';$('#cover-output').value=cover;render();}
function tab(name){for(const b of $$('[data-tab]')){b.classList.toggle('active',b.dataset.tab===name);b.setAttribute('aria-pressed',b.dataset.tab===name);}for(const p of $$('.tab-panel'))p.hidden=p.id!==name;}
for(const el of $$('[data-field]'))el.addEventListener('input',()=>{resume[el.dataset.field]=el.value;render();save();});
for(const b of $$('[data-tab]'))b.addEventListener('click',()=>tab(b.dataset.tab));
for(const b of $$('[data-template]'))b.addEventListener('click',()=>{template=b.dataset.template;render();save();});
for(const b of $$('[data-color]'))b.addEventListener('click',()=>{color=b.dataset.color;render();save();});
$('#open-review').addEventListener('click',()=>{tab('review');if(window.innerWidth<=900)document.querySelector('.editor-heading').scrollIntoView({behavior:'smooth'});});
$('#sample').addEventListener('click',()=>{if(!confirm('Replace the current draft with fictional example content?'))return;resume={...example};cover='';populate();save();toast('Fictional example loaded. Replace all details with your own.');});
$('#reset').addEventListener('click',()=>{if(!confirm('Clear the current resume and cover letter?'))return;resume={...blank};cover='';populate();tab('content');save();toast('New resume started.');});
$('#download').addEventListener('click',()=>{if(!resume.name.trim()){toast('Add your name before exporting.');return;}window.print();});
$('#cover-output').addEventListener('input',e=>{cover=e.target.value;save();});
$('#copy-cover').addEventListener('click',async()=>{if(!cover.trim()){toast('Generate or type a draft first.');return;}try{await navigator.clipboard.writeText(cover);toast('Draft copied.');}catch{toast('Select the cover letter text and copy it manually.');}});
for(const b of $$('[data-assist]'))b.addEventListener('click',async()=>{
  if(!resume.role.trim()){toast('Add a target role first.');return;}
  const kind=b.dataset.assist,useModel=$('#use-ai').checked;
  if(kind==='summary'&&resume.summary.trim()&&!confirm('Replace the existing summary with a new draft?'))return;
  if(kind==='cover'&&cover.trim()&&!confirm('Replace the existing cover letter with a new draft?'))return;
  if(useModel&&!confirm('Send your resume content and target job to the configured Ollama instance? Contact fields are excluded.'))return;
  const draftAtStart=JSON.stringify(resume),oldCover=cover;let generated;
  b.disabled=true;const label=b.textContent;b.textContent='Drafting…';
  try{
    if(useModel){const result=await fetch('./api/assist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({resume,kind,useModel:true})});const data=await result.json();if(!result.ok)throw Error(data.error||'AI request failed.');generated=data.text;}
    else generated=assist(resume,kind);
    if(draftAtStart!==JSON.stringify(resume)||oldCover!==cover){toast('Draft changed during generation. Please try again.');return;}
    if(kind==='summary')resume.summary=generated;else cover=generated;
    populate();save();toast(useModel?'AI draft created. Verify every claim.':'Offline draft created. Personalize before using.');
  }catch(error){toast(error.message||'Unable to generate draft.');}finally{b.disabled=false;b.textContent=label;}
});
populate();
if(!stored)$('#save-status').textContent='Fictional example · edit to start';
if(!location.hostname.endsWith('.github.io'))fetch('./api/status').then(r=>r.json()).then(d=>{if(d.modelConfigured){$('#use-ai').disabled=false;$('#ai-description').textContent='Optional Ollama model: '+d.model+'. Contact fields excluded from model input.';}}).catch(()=>{});

else {$('#ai-description').textContent='Hosted demo: offline writing helper. Run locally to enable Ollama AI.';}
