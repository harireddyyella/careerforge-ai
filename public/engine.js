// Pure, deterministic resume utilities. Shared by browser and tests.
export const fields = ['name','role','email','phone','location','links','summary','skills','education','experience','projects','certifications','job'];
export const blank = Object.fromEntries(fields.map(key => [key,'']));
export const example = {
  name:'Alex Morgan', role:'Junior DevOps Engineer', email:'alex@example.com', phone:'', location:'Hyderabad, India', links:'github.com/example',
  summary:'Computer Science graduate with hands-on experience building and deploying containerized applications. Interested in cloud infrastructure, automation and reliable software delivery.',
  skills:'Linux, Git, Docker, Python, GitHub Actions, SQL, AWS',
  education:'B.Tech in Computer Science | Example Institute of Technology | 2026',
  experience:'',
  projects:'Containerized chat application | Node.js, Docker\n- Built a real-time messaging application and packaged it in Docker.\n- Automated tests using GitHub Actions.\n\nInfrastructure lab | Linux, AWS\n- Configured a Linux web server and documented deployment steps.',
  certifications:'', job:''
};
export function normalize(input={}) {
  const value = input && typeof input === 'object' ? input : {};
  return Object.fromEntries(fields.map(k => [k, typeof value[k] === 'string' ? value[k].slice(0,12000) : '']));
}
const stop = new Set('a an the to for and or of in on at as is are be with by from that this you your our we will can have has must should work working team ability strong excellent good required preferred years year experience knowledge relevant skills role using use including about job position candidate join responsibilities requirements looking apply opportunity'.split(' '));
export function words(value) {
  return (String(value).toLowerCase().match(/[a-z][a-z0-9+#.-]*/g) || []).map(w=>w.replace(/[.-]+$/,'')).filter(w=>w.length>1 && !stop.has(w));
}
export function keywords(text) {
  const freq = new Map();
  for(const w of words(text)) freq.set(w,(freq.get(w)||0)+1);
  return [...freq].sort((a,b)=>b[1]-a[1]).map(([w])=>w).slice(0,24);
}
export function analyze(input) {
  const r=normalize(input);
  const checks=[
    ['Name and target role', Boolean(r.name.trim()&&r.role.trim()),15],
    ['Contact information', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim()),15],
    ['Professional summary',r.summary.trim().split(/\s+/).filter(Boolean).length>=15,15],
    ['Relevant skills',r.skills.split(/[,\n]/).map(s=>s.trim()).filter(Boolean).length>=3,15],
    ['Education',Boolean(r.education.trim()),10],
    ['Projects or work experience',Boolean((r.projects+r.experience).trim()),20],
    ['Action-oriented achievements',/\b(built|developed|designed|implemented|automated|configured|created|improved|managed|deployed|led|tested|analyzed)\b/i.test(r.projects+' '+r.experience),10]
  ];
  const score=checks.reduce((sum,[,ok,points])=>sum+(ok?points:0),0);
  const target=keywords(r.job), actual=new Set(words([r.role,r.summary,r.skills,r.education,r.experience,r.projects,r.certifications].join(' ')));
  const matched=target.filter(w=>actual.has(w)), missing=target.filter(w=>!actual.has(w));
  return {score,checks:checks.map(([label,ok])=>({label,ok})), matched,missing,match:target.length?Math.round(matched.length/target.length*100):null};
}
export function assist(input, kind='summary') {
  const r=normalize(input), role=r.role.trim()||'the target role', skills=r.skills.split(/[,\n]/).map(s=>s.trim()).filter(Boolean).slice(0,5);
  const skillText=skills.length?' with skills in '+skills.join(', '):'';
  if(kind==='cover') return 'Dear Hiring Manager,\n\nI am writing to express interest in the '+role+' position. '+(skills.length?'My background includes '+skills.join(', ')+'. ':'')+(r.education.trim()?'My education has prepared me to continue learning and contribute to meaningful work. ':'')+(r.projects.trim()||r.experience.trim()?'I would welcome the opportunity to discuss the experience described in my resume and how it aligns with your requirements. ':'')+'\n\nThank you for considering my application. I look forward to discussing how I can contribute to your team.\n\nSincerely,\n'+(r.name.trim()||'[Your name]');
  return 'Motivated candidate seeking a '+role+' opportunity'+skillText+'. '+(r.projects.trim()||r.experience.trim()?'Brings practical experience from the projects or roles listed below. ':'')+'Committed to continuous learning, collaboration and contributing to quality outcomes.';
}
