import {blank,example,normalize,analyze,assist} from './engine.js';
import {templates,templateById,sectionOrder,primarySections,supportingSections} from './templates.js?v=2';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const storageKey='careerforge.v1';
const styles=templates.map(t=>t.id),colors=['#21354c','#126a65','#3158a3','#333333','#754e4a','#674d89','#B04B39','#875d47',...templates.map(t=>t.color)];
let resume={...example},template='classic',color=colors[0],cover='',timer;
let stored=false;
try{const raw=localStorage.getItem(storageKey);if(raw){const data=JSON.parse(raw);resume=normalize(data.resume);template=styles.includes(data.template)?data.template:'classic';color=colors.includes(data.color)?data.color:colors[0];cover=typeof data.cover==='string'?data.cover:'';stored=true;}}catch{}
function toast(msg){const node=$('#toast');node.textContent=msg;node.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>node.classList.remove('visible'),4200);}
function element(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function save(){try{localStorage.setItem(storageKey,JSON.stringify({resume,template,color,cover}));$('#save-status').textContent='✓ Draft saved locally';}catch{$('#save-status').textContent='Draft not saved — storage unavailable';}}
function section(paper,title,body,lines=false,key=''){if(!body.trim())return;const s=element('section',undefined,'resume-section section-'+key);s.append(element('h3',title));if(lines){for(const line of body.split('\n')){if(!line.trim()){s.append(element('div',undefined,'line-gap'));continue;}const isBullet=/^[-•]\s*/.test(line);s.append(element('div',isBullet?'• '+line.replace(/^[-•]\s*/, ''):line,'resume-line'+(isBullet?' bullet':'')));}}else s.append(element('p',body));paper.append(s);}
const titles={summary:'Professional Summary',skills:'Skills',experience:'Experience',projects:'Projects',education:'Education',certifications:'Certifications'};
function renderDocument(paper,data,style,accent){
  paper.className='paper '+style;paper.style.setProperty('--accent',accent);paper.replaceChildren();
  const header=element('header',undefined,'resume-head');
  header.append(element('h2',data.name.trim()||'Your Name'),element('p',data.role.trim()||'Your target role','role'));
  const contact=element('div',undefined,'contact');
  for(const item of [data.email,data.phone,data.location,data.links].filter(x=>x.trim()))contact.append(element('span',item));
  header.append(contact);paper.append(header);
  const add=(container,key)=>section(container,titles[key],data[key],!['summary','skills'].includes(key),key);
  if(templateById(style).category==='Two column'){
    const columns=element('div',undefined,'resume-columns'),main=element('div',undefined,'resume-main'),side=element('div',undefined,'resume-side');
    primarySections.forEach(k=>add(main,k));supportingSections.forEach(k=>add(side,k));columns.append(main,side);paper.append(columns);
  }else sectionOrder(style).forEach(k=>add(paper,k));
  if(![data.summary,data.skills,data.experience,data.projects,data.education,data.certifications].some(x=>x.trim()))paper.append(element('div','Your resume content will appear here as you fill in the editor.','empty-preview'));
}
function render(){
  renderDocument($('#paper'),resume,template,color);
  $('#template-label').textContent=templateById(template).name+' · A4';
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
function chooseTemplate(id){template=id;color=templateById(id).color;render();save();}
function loadExample(id=template){if(!confirm('Replace your current draft with this fictional example resume?'))return;resume={...templateById(id).example};cover='';chooseTemplate(id);populate();save();toast('Example loaded. Replace the fictional details with your own.');}
function renderGallery(target,filter='All',modal=false){
  target.replaceChildren();
  for(const t of templates.filter(t=>filter==='All'||t.category===filter)){
    const b=element('button',undefined,'template');b.type='button';b.dataset.template=t.id;b.setAttribute('aria-pressed',String(t.id===template));
    const preview=element('div',undefined,'template-preview');preview.setAttribute('aria-hidden','true');const miniature=element('article');renderDocument(miniature,t.example,t.id,t.color);preview.append(miniature);
    b.append(preview,element('strong',t.name),element('small',modal?t.example.role:t.category));
    b.title=t.description;b.addEventListener('click',()=>{chooseTemplate(t.id);if(modal){$('#gallery').close();tab('design');}if(innerWidth<=900)$('#paper').scrollIntoView({behavior:'smooth',block:'start'});});
    target.append(b);
  }
}
function filterGallery(value){for(const b of $$('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===value));renderGallery($('#gallery-grid'),value,true);}
renderGallery($('#template-grid'));filterGallery('All');
for(const b of $$('[data-filter]'))b.addEventListener('click',()=>filterGallery(b.dataset.filter));
for(const b of $$('[data-gallery]'))b.addEventListener('click',()=>{$('#gallery').showModal();});
$('#close-gallery').addEventListener('click',()=>$('#gallery').close());
$('#load-design-example').addEventListener('click',()=>loadExample());

for(const b of $$('[data-color]'))b.addEventListener('click',()=>{color=b.dataset.color;render();save();});
$('#open-review').addEventListener('click',()=>{tab('review');if(window.innerWidth<=900)document.querySelector('.editor-heading').scrollIntoView({behavior:'smooth'});});
$('#sample').addEventListener('click',()=>loadExample());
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
