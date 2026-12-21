import {analyze,normalizeIssue,rankRelated,buildReport} from '../src/core.js';
import {scenarios} from './scenarios.js';
import {loadJira,postReview} from './bridge.js';

const app=document.getElementById('app');
const preview=typeof __CAUSENVIQ_PREVIEW__!=='undefined' && __CAUSENVIQ_PREVIEW__;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={mode:'demo',scenario:scenarios[0],records:scenarios[0].records,tab:'overview',selected:null,query:'',filter:'All',checks:[],reviewed:false,posting:false,loading:false,error:'',notice:'',scanned:0,related:[],expanded:null,excluded:new Set()};
const tabs=[['overview','Overview'],['evidence','Evidence'],['hypotheses','Hypotheses'],['response','Response plan'],['report','Handover']];
const data=()=>analyze(state.records.filter(r=>!state.excluded.has(r.id)));
const incident=()=>state.records[0];
function current(a){return a.hypotheses.find(x=>x.id===state.selected)||a.hypotheses[0];}
function resetReview(){state.checks=[];state.reviewed=false;state.notice='';state.error='';}
function chooseScenario(id){picked='';state.scenario=scenarios.find(x=>x.id===id)||scenarios[0];state.records=state.scenario.records;state.mode='demo';state.selected=null;state.tab='overview';state.filter='All';state.query='';state.expanded=null;state.excluded.clear();resetReview();}
function fmtTime(s){return s?new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'UTC'}).format(new Date(s))+' UTC':'Not timestamped';}
function chip(text,kind='neutral'){return '<span class="chip '+kind+'">'+esc(text)+'</span>';}
const safeTitle=()=>esc(incident()?.title||'No incident loaded');
const section=(title,subtitle,body)=>'<section class="panel"><div class="panel-title"><div><h2>'+title+'</h2>'+(subtitle?'<p>'+subtitle+'</p>':'')+'</div></div>'+body+'</section>';
const button=(action,content,kind='secondary',extra='')=>'<button class="btn '+kind+'" data-action="'+action+'" '+extra+'>'+content+'</button>';
let picked='',collapsed=false;
const root=document.documentElement;
try{root.dataset.theme=localStorage.getItem('cvq-theme')||'dark';root.dataset.motion=localStorage.getItem('cvq-motion')||'on'}catch{}
const icons={
 change:'M4 4h16v16H4z M4 10h16M4 15h16M12 4v6M8 10v5M16 10v5M12 15v5',
 network:'M9 3h6v6H9zM12 9v4M5 17v-4h14v4M2 17h6v5H2zM16 17h6v5h-6z',
 alert:'M12 2 21 6v6q0 6-9 10-9-4-9-10V6zM12 8v5M12 16h.1',
 check:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12l3 3 5-6',
 past:'M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l4 2',
 idea:'M12 2 22 12 12 22 2 12zM12 8v5M12 16h.1',
 sun:'M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2',
 moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',
 pulse:'M2 12h5l3-8 4 16 3-8h5'};
function ico(k){return '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'}
function toolsUI(){
 return ['theme','motion'].map(key=>{
 const dark=root.dataset.theme!=='light',move=root.dataset.motion!=='off';
 const label=key==='theme'?(dark?'Light':'Dark'):(move?'Reduce motion':'Enable motion');
 return button(key,ico(key==='theme'?(dark?'sun':'moon'):'pulse')+label,'secondary switcher');
 }).join('');
}
function model(a){
 const demo=state.mode==='demo'&&state.scenario.id==='trace';
 const nodes=a.records.map(r=>({key:r.id,title:r.title,body:r.detail,tag:r.type,meta:r.id+' · '+(r.time?fmtTime(r.time):r.id==='INC-8821'?'Mar 2026':'Undated'),icon:({'Change':'change','Security alert':'alert','Verification':'check','Historical incident':'past'})[r.type]||'network'}));
 const links=[];
 const add=(u,v,label,style)=>{if(nodes.some(n=>n.key===u)&&nodes.some(n=>n.key===v))links.push({u,v,label,style})};
 const hs=demo?a.hypotheses.filter(h=>['config','identity'].includes(h.id)):a.hypotheses;
 hs.forEach((h,i)=>{
 nodes.push({key:h.id,title:h.name,body:h.checks.join(' '),tag:'Hypothesis',meta:'H'+(i+1)+' · '+h.score+'/'+h.max+' points',icon:'idea',hyp:true});
 for(const r of a.records){
 const has=s=>s.sources.some(x=>x.id===r.id);
 if(h.support.some(has))add(r.id,h.id,'Supports','infer');
 if(h.against.some(has))add(r.id,h.id,'Counters','against');
 }
 });
 if(demo){
 add('CR-4022','CVQ-101','Precedes','fact');
 add('CVQ-101','NET-104','Precedes','fact');
 add('CVQ-101','PHY-01','Link up after outage','fact');
 add('AUTH-03','CR-4022','Earlier event','fact');
 }
 return {nodes,links};
}
function graphUI(a){
 const {nodes,links}=model(a);
 const chosen=nodes.find(n=>n.key===picked)||nodes.find(n=>n.hyp)||nodes[0];
 const list=links.filter(l=>[l.u,l.v].includes(chosen.key));
 const card=n=>'<button class="vertex '+n.icon+'" data-node="'+esc(n.key)+'" aria-pressed="'+(n===chosen)+'"><span class="glyph">'+ico(n.icon)+'</span><span><small>'+esc(n.meta)+'</small><b>'+esc(n.title)+'</b></span></button>';
 const group=ns=>'<div class="lane">'+ns.map(card).join('')+'</div>';
 const records=nodes.filter(n=>!n.hyp);
 const lanes=state.mode==='demo'&&state.scenario.id==='trace'?[['CR-4022','AUTH-03','INC-8821'],['CVQ-101','NET-104','PHY-01']].map(ids=>ids.map(k=>records.find(n=>n.key===k)).filter(Boolean)):[records.filter((_,i)=>i%2===0),records.filter((_,i)=>i%2)];
 const detail='<aside class="detail '+chosen.icon+'"><div class="linehead"><span class="glyph">'+ico(chosen.icon)+'</span>'+chip(chosen.tag)+'</div><h3>'+esc(chosen.title)+'</h3><small>'+esc(chosen.meta)+'</small><p>'+esc(chosen.body)+'</p><h4>Connections</h4>'+(list.map(l=>'<button data-node="'+esc(l.u===chosen.key?l.v:l.u)+'" class="relation '+l.style+'">'+esc(l.label)+' · '+esc(nodes.find(n=>n.key===(l.u===chosen.key?l.v:l.u)).title)+'</button>').join('')||'<p>No linked signals</p>')+button('inspect',chosen.hyp?'Compare hypotheses →':'Open evidence →','primary','data-id="'+esc(chosen.key)+'"')+'</aside>';
 return '<section class="panel map"><div class="linehead"><h2>Causal Evidence Chain</h2>'+button('drawer',collapsed?'Show inspector':'Hide inspector')+'</div><div class="legend"><span>Recorded sequence</span><span>Inferred support</span><span>Counterevidence</span></div><div class="mapbody '+(collapsed?'wide':'')+'"><div class="plot"><svg class="wires" aria-hidden="true"></svg>'+lanes.concat([nodes.filter(n=>n.hyp)]).filter(l=>l.length).map(group).join('')+'</div>'+(collapsed?'':detail)+'</div><p class="hint">Select a node to trace its connections. Sequence alone does not establish cause.</p></section>';
}
function wire(){
 const plot=app.querySelector('.plot');if(!plot)return;
 const box=plot.getBoundingClientRect(),ns=[...plot.querySelectorAll('[data-node]')];
 const pt=k=>ns.find(n=>n.dataset.node===k)?.getBoundingClientRect();
 const shapes=model(data()).links.map((l,i)=>{
 const a=pt(l.u),b=pt(l.v);if(!a||!b)return '';
 const vert=Math.abs(a.x-b.x)<5,dir=b.x>a.x?1:-1;
 let x=(vert?a.right:dir>0?a.right:a.left)-box.left,y=a.y+a.height/2-box.y;
 let X=(vert?b.right:dir>0?b.left:b.right)-box.left,Y=b.y+b.height/2-box.y;
 let bend=vert?20:(X-x)*.48;
 let path='M'+x+' '+y+' C'+(x+bend)+' '+y+' '+(vert?X+bend:X-bend)+' '+Y+' '+X+' '+Y;
 const target=ns.find(n=>n.dataset.node===l.v),source=ns.find(n=>n.dataset.node===l.u);
 const lanes=[...plot.querySelectorAll('.lane')],from=lanes.indexOf(source.parentElement),to=lanes.indexOf(target.parentElement);
 const corridor=(sx,sy,ex,ey,mid)=>'M'+sx+' '+sy+' C'+mid+' '+sy+' '+mid+' '+ey+' '+ex+' '+ey;
 if(from===to&&Math.abs(a.top-b.top)<a.height+55){
   const down=a.top<b.top;
   path=corridor(a.left+a.width/2-box.left,(down?a.bottom:a.top)-box.top,b.left+b.width/2-box.left,(down?b.top:b.bottom)-box.top,a.left+a.width/2-box.left);
 }else if(innerWidth<=580&&target.classList.contains('idea')){
   const mid=from===0?a.right-box.x+10: a.left-box.x-10;
   const sy=a.y-box.y+a.height/2,tx=b.x-box.x+b.width/2,ty=b.y-box.y;
   path='M'+((from===0?a.right:a.left)-box.x)+' '+sy+' Q'+mid+' '+sy+' '+mid+' '+(sy+7)+' V'+(ty-20)+' Q'+mid+' '+(ty-12)+' '+(mid+(tx>mid?8:-8))+' '+(ty-12)+' H'+tx+' V'+ty;
 }else if(to-from===2){
   const mid=x+plot.clientWidth*.029,end=X-plot.clientWidth*.028;
   const gap=a.top<box.y+box.height*.4?10:a.top>box.y+box.height*.6?box.height-10:a.bottom-box.y+13;
   path='M'+x+' '+y+' Q'+mid+' '+y+' '+mid+' '+(y+(gap>y?10:-10))+' L'+mid+' '+gap+' H'+end+' V'+Y+' H'+X;
 }
 return '<g class="edge '+l.style+'" data-u="'+esc(l.u)+'" data-v="'+esc(l.v)+'"><title>'+esc(l.u+' · '+l.label+' · '+l.v)+'</title><path d="'+path+'" marker-end="url(#arr'+l.style+')"/><path class="hit" d="'+path+'"/></g>';
 });
 plot.querySelector('svg.wires').innerHTML='<defs>'+['fact','infer','against'].map(s=>'<marker id="arr'+s+'" class="'+s+'" orient="auto" markerWidth="6" markerHeight="6" refX="6" refY="3"><path fill="currentColor" d="M0 0L6 3L0 6z"/></marker>').join('')+'</defs>'+shapes.join('');
 trace();
}
function trace(key){
 const active=key||app.querySelector('.vertex[aria-pressed=true]')?.dataset.node;
 const near=new Set([active]);
 app.querySelectorAll('.edge').forEach(e=>{const {u,v}=e.dataset,on=u===active||v===active;e.classList.toggle('lit',on);if(on){near.add(u);near.add(v)}});
 app.querySelectorAll('.vertex').forEach(n=>n.classList.toggle('near',near.has(n.dataset.node)));
}
const resizeGraph=new ResizeObserver(wire);
for(const ev of ['pointerover','focusin'])app.addEventListener(ev,e=>{const t=e.target.closest('.vertex,.edge');if(t)trace(t.dataset.node||t.dataset.u)});
for(const ev of ['pointerout','focusout'])app.addEventListener(ev,e=>{if(e.target.closest('.vertex,.edge'))trace()});
app.addEventListener('keydown',e=>{if(e.key==='Escape'&&app.querySelector('.detail'))app.querySelector('[data-action=drawer]').click()});
app.addEventListener('click',e=>{
 const n=e.target.closest('button[data-node]');if(!n)return;
 picked=n.dataset.node;collapsed=false;
 const box=app.querySelector('.map');resizeGraph.disconnect();box.outerHTML=graphUI(data());resizeGraph.observe(app.querySelector('.plot'));
 [...app.querySelectorAll('.vertex')].find(v=>v.dataset.node===picked)?.focus({preventScroll:true});if(innerWidth<=770)app.querySelector('.detail')?.scrollIntoView({block:'nearest'});
});

function header(){
 return '<header class="top"><div class="brand"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="42" height="42" aria-hidden="true"><defs><linearGradient id="cvqArc" x1="0" x2="0.9" y1="0" y2="1"><stop stop-color="#20efcf"/><stop offset=".53" stop-color="#22d3ee"/><stop offset="1" stop-color="#9381ff"/></linearGradient></defs><rect width="96" height="96" rx="23" fill="#09162c"/><path d="M71 26a31 31 0 1 0 0 44" stroke="url(#cvqArc)" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M36 38l13 10-13 10m13-10h27" stroke="#dceeff" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/><circle cx="36" cy="38" r="5" fill="#28e7ce"/><circle cx="36" cy="58" r="5" fill="#aa93ff"/><circle cx="74" cy="48" r="6" fill="#22d3ee"/></svg><div><strong>Causenviq</strong><small>Incident intelligence</small></div></div><div class="top-actions">'+toolsUI()+chip(state.mode==='demo'?'SYNTHETIC DEMO':'JIRA WORKSPACE',state.mode==='demo'?'amber':'teal')+(!preview?button('load',state.loading?'Loading…':'Load Jira','secondary',(state.loading||state.posting)?'disabled':''):'')+'</div></header>';
}
function toolbar(a){
 return '<div class="case-heading"><div class="case-title"><div class="eyebrow">'+esc(incident()?.id)+(state.mode==='demo'?' · '+esc(state.scenario.severity.toUpperCase()):'')+'</div><h1>'+safeTitle()+'</h1><p>'+esc(state.mode==='demo'?state.scenario.description:'Investigation based on Jira issues accessible to the signed-in user.')+'</p></div><div class="controls"><label for="scenario">Demo scenario</label><select id="scenario" '+(state.posting||state.loading?'disabled':'')+'>'+scenarios.map(s=>'<option value="'+s.id+'" '+(state.mode==='demo'&&state.scenario.id===s.id?'selected':'')+'>'+esc(s.name)+'</option>').join('')+(state.mode==='live'?'<option selected disabled value="live">Live Jira issue</option>':'')+'</select></div></div><div class="metrics">'+[
 ['Evidence records',a.records.length+'/'+state.records.length,'Included in analysis'],
 ['Competing explanations',a.hypotheses.length,'Ranked by rule weights'],
 ['Counter-signals',a.hypotheses.reduce((s,h)=>s+h.against.length,0),'Across hypotheses'],
 ['Review status',state.reviewed?'Approved':'Pending',state.mode==='demo'?'Demo only':'Human-controlled']
 ].map(([label,value,caption])=>'<div class="metric"><span>'+label+'</span><strong>'+esc(value)+'</strong><small>'+caption+'</small></div>').join('')+'</div>';
}
function notice(){
 return (state.error?'<div role="alert" class="banner error">'+esc(state.error)+'</div>':'')+(state.notice?'<div role="status" class="banner success">'+esc(state.notice)+'</div>':'')+'<div class="banner '+(state.mode==='demo'?'demo':'info')+'"><b>'+(state.mode==='demo'?'Synthetic environment.':'Live Jira evidence.')+'</b> '+(state.mode==='demo'?'All records are fictional. Reviews are local and never posted.':'Scanned '+state.scanned+' accessible recent issues in this project. Related records use shared-term ranking. No event times inferred from Jira update dates.')+'</div>';
}
function renderOverview(a){
 const h=a.hypotheses[0];
 const hypothesis=h?'<div class="primary-hyp"><div>'+chip(h.category,'teal')+'<h3>'+esc(h.name)+'</h3><p>'+esc(h.assessment)+'</p></div><div class="score"><strong>'+h.score+'<small>/'+h.max+'</small></strong><span>heuristic points</span></div></div><progress class="bar" aria-label="Heuristic evidence score" value="'+h.score+'" max="'+h.max+'"></progress><div class="signal-summary"><div><b>'+h.support.length+'</b> supporting signals</div><div><b>'+h.against.length+'</b> counter-signals</div><div><b>'+h.sourceCount+'</b> cited sources</div></div>'+button('hypotheses','Compare hypotheses →','primary'):'<div class="empty">No matching evidence. Add or include more records before forming a conclusion.</div>';
 const sequence='<div class="timeline">'+a.timeline.map(e=>'<div class="time-item"><time>'+esc(fmtTime(e.time))+'</time><div class="time-track"><i></i></div><div><b>'+esc(e.title)+'</b><small>'+esc(e.id)+' · '+esc(e.type)+'</small></div></div>').join('')+(a.untimed.length?'<div class="untimed"><strong>'+a.untimed.length+' undated records</strong><p>Retained as evidence without a fabricated event time.</p></div>':'')+'</div>';
 return graphUI(a)+'<div class="two">'+section('Leading explanation','Ranked indicators, not a confirmed root cause.',hypothesis)+section('Event sequence','Explicit event times only.',sequence)+'</div>'+section('Ranked explanations','Select a possibility to inspect the evidence.',a.hypotheses.length?'<div class="rank-list">'+a.hypotheses.map(h=>'<button class="rank" data-action="select-h" data-id="'+esc(h.id)+'"><span>'+esc(h.name)+'</span><progress class="rank-bar" aria-label="Heuristic evidence score" value="'+h.score+'" max="'+h.max+'"></progress><b>'+h.score+'/'+h.max+'</b></button>').join('')+'</div>':'<p>No hypotheses available.</p>');
}
function renderEvidence(a){
 const kinds=['All',...new Set(state.records.map(x=>x.type))];
 const filtered=state.records.filter(r=>(state.filter==='All'||r.type===state.filter)&&[r.id,r.title,r.detail].join(' ').toLowerCase().includes(state.query.toLowerCase()));
 return section('Evidence register','Search records, inspect excerpts and exclude irrelevant information to recalculate the chain.',
  '<div class="filter-row"><input id="search" aria-label="Search evidence" placeholder="Search issue key, title or detail…" value="'+esc(state.query)+'"><select id="filter" aria-label="Filter evidence type">'+kinds.map(k=>'<option '+(k===state.filter?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select></div><div class="record-list">'+(filtered.length?filtered.map(r=>'<article class="record '+(state.excluded.has(r.id)?'excluded':'')+'"><div class="record-top"><div>'+chip(r.type,'neutral')+'<span class="issue-key">'+esc(r.id)+'</span></div><label class="include"><input type="checkbox" data-include="'+esc(r.id)+'" '+(!state.excluded.has(r.id)?'checked':'')+(r.id===incident().id?' disabled':'')+'> Include</label></div><button class="record-open" data-action="toggle-record" data-id="'+esc(r.id)+'" aria-expanded="'+(state.expanded===r.id)+'"><b>'+esc(r.title)+'</b><span>'+(state.expanded===r.id?'−':'+')+'</span></button><p>'+esc(state.expanded===r.id?r.detail:r.detail.slice(0,155)+(r.detail.length>155?'…':''))+'</p><small>'+esc(r.time?fmtTime(r.time):r.updated?'Jira updated: '+new Date(r.updated).toLocaleString():'No event timestamp')+'</small></article>').join(''):'<div class="empty">No evidence matches your search.</div>')+'</div>');
}
function renderHypotheses(a){
 const h=current(a);
 if(!h)return section('Hypotheses','','<div class="empty">Insufficient signals. Review your evidence selection.</div>');
 const signals=(list,kind)=>list.length?list.map(s=>'<div class="signal"><div class="signal-label"><strong>'+esc(s.label)+'</strong>'+chip((kind==='support'?'+':'−')+s.weight+' points',kind==='support'?'teal':'amber')+'</div>'+s.sources.map(x=>'<div class="excerpt"><b>'+esc(x.id)+'</b><p>'+esc(x.excerpt)+'</p></div>').join('')+'</div>').join(''):'<p class="muted">No matching '+(kind==='support'?'supporting':'contradictory')+' signals in the included records. This is not proof of absence.</p>';
 return '<div class="hyp-grid"><aside class="panel hypothesis-list"><h2>Explanations</h2>'+a.hypotheses.map(x=>'<button class="hyp-option '+(h.id===x.id?'active':'')+'" data-action="select-h" data-id="'+x.id+'"><small>'+esc(x.category)+'</small><b>'+esc(x.name)+'</b><span>'+x.score+'/'+x.max+' points · '+x.sourceCount+' sources</span></button>').join('')+'</aside><section class="panel"><div class="primary-hyp"><div>'+chip(h.category,'teal')+'<h2>'+esc(h.name)+'</h2><p>'+esc(h.assessment)+'</p></div><div class="score"><strong>'+h.score+'<small>/'+h.max+'</small></strong><span>heuristic points</span></div></div><div class="formula"><span>+'+h.positive+' support</span><span>−'+h.negative+' counterevidence</span><b>= '+h.score+' points</b></div><h3 class="subhead">Supporting evidence</h3>'+signals(h.support,'support')+'<h3 class="subhead amber-text">Counterevidence</h3>'+signals(h.against,'against')+'<h3 class="subhead">Validation still required</h3><ul class="checks">'+h.checks.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+button('response','Review leading explanation →','primary')+'</section></div>';
}
function renderResponse(a){
 const h=a.hypotheses[0];
 return section('Response plan','The leading explanation is a working hypothesis. Mark each validation item as reviewed only after performing the appropriate check.',
 h?'<div class="review-head"><div>'+chip(h.category,'teal')+'<h3>'+esc(h.name)+'</h3></div><strong>'+state.checks.length+'/'+h.checks.length+'</strong></div><progress class="bar" aria-label="Checklist progress" value="'+state.checks.length+'" max="'+h.checks.length+'"></progress><div class="check-list">'+h.checks.map((c,i)=>'<label class="check"><input type="checkbox" data-check="'+i+'" '+(state.checks.includes(i)?'checked':'')+'><span><b>'+esc(c)+'</b><small>'+(state.checks.includes(i)?'Marked reviewed':'Pending human review')+'</small></span></label>').join('')+'</div><div class="banner info"><b>Safety gate.</b> Review does not confirm root cause or execute device changes. Authorization remains with the responsible engineering team.</div>'+button('report','Prepare handover →','primary'):'<div class="empty">Collect more evidence before generating a response plan.</div>');
}
function renderReport(a){
 const report=buildReport(a,incident(),state.checks,state.mode);
 const h=a.hypotheses[0],ready=!!h&&state.checks.length===h.checks.length;
 return section('Incident handover','Generate an evidence-linked note for the incident owner. Only an approved live review can be posted to Jira.',
 '<textarea id="reportText" readonly aria-label="Generated incident handover">'+esc(report)+'</textarea><div class="actions">'+button('copy','Copy report')+button('download','Download .txt')+button('rovo','Copy Rovo brief')+'</div><div class="approval"><label class="check"><input id="approval" type="checkbox" '+(state.reviewed?'checked':'')+(ready&&!state.posting?'':' disabled')+'><span><b>I reviewed the cited evidence and validation checklist.</b><small>'+(ready?'Approval applies only to this report. Changes to evidence reset approval.':'Complete the response checklist to enable approval.')+'</small></span></label>'+button('post',state.posting?'Posting…':state.mode==='demo'?'Record demo approval':'Post approved Jira comment','primary',state.reviewed&&!state.posting&&ready?'':'disabled')+'</div>');
}
function render(){
 resizeGraph.disconnect();const a=data();
 app.innerHTML=header()+'<div class="workspace">'+toolbar(a)+notice()+'<nav class="tabs" aria-label="Investigation steps">'+tabs.map(([id,label])=>'<button data-action="'+id+'" class="'+(state.tab===id?'active':'')+'" aria-current="'+(state.tab===id?'page':'false')+'">'+label+'</button>').join('')+'</nav><div class="content">'+({overview:renderOverview,evidence:renderEvidence,hypotheses:renderHypotheses,response:renderResponse,report:renderReport}[state.tab](a))+'</div><footer><span>Causenviq UI 2.1 · Causal Evidence Chain</span><span>'+esc(a.limitations)+'</span></footer></div>';const plot=app.querySelector('.plot');if(plot)resizeGraph.observe(plot);
}
async function copyText(s){if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(s);else {const t=document.createElement('textarea');t.value=s;document.body.append(t);t.select();if(!document.execCommand('copy')){t.remove();throw Error('Copy unavailable; select the report manually.');}t.remove();}}
async function live(){
 state.loading=true;state.error='';render();
 try{
  const result=await loadJira(normalizeIssue,rankRelated);
  picked='';state.records=result.records; state.mode='live';state.scanned=result.scanned;state.related=result.related;state.tab='overview';state.query='';state.filter='All';state.selected=null;state.excluded.clear();resetReview();
 }catch(e){state.error='Unable to load live Jira evidence: '+e.message+'. Existing workspace retained.';}
 finally{state.loading=false;render();}
}
app.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-action]');if(!b||b.disabled)return;
 const action=b.dataset.action;
 if(['theme','motion'].includes(action)){
 const d=root.dataset;d[action]=action==='theme'?(d.theme==='light'?'dark':'light'):(d.motion==='off'?'on':'off');
 try{localStorage.setItem('cvq-'+action,d[action])}catch{}
 app.querySelector('.top').outerHTML=header();app.querySelector('[data-action='+action+']').focus({preventScroll:true});return}
 if(action==='drawer'){collapsed=!collapsed;render();app.querySelector('[data-action=drawer]').focus({preventScroll:true});return}
 if(action==='inspect'){const k=b.dataset.id;if(data().hypotheses.some(h=>h.id===k)){state.selected=k;state.tab='hypotheses'}else{state.query=k;state.filter='All';state.expanded=k;state.tab='evidence'}render();return}
 if(action==='load'&&!state.posting&&!state.loading){await live();return;}
 if(tabs.some(x=>x[0]===action)){state.tab=action;state.notice='';render();return;}
 if(action==='select-h'){state.selected=b.dataset.id;state.tab='hypotheses';render();return;}
 if(action==='toggle-record'){state.expanded=state.expanded===b.dataset.id?null:b.dataset.id;render();return;}
 const a=data(),report=buildReport(a,incident(),state.checks,state.mode);
 if(action==='copy'){try{await copyText(report);state.notice='Report copied.';}catch(err){state.error=err.message;}render();}
 if(action==='rovo'){const brief='Investigate the following '+(state.mode==='demo'?'SYNTHETIC demonstration':'Jira')+' evidence using the Causenviq Analyze causal evidence action. Separate facts, hypotheses and counterevidence. Do not execute changes.\n'+a.records.map(r=>r.id+': '+r.title+' — '+r.detail).join('\n');try{await copyText(brief);state.notice='Rovo brief copied. Paste it into the Causenviq agent in Rovo Chat after deployment.';}catch(err){state.error=err.message;}render();}
 if(action==='download'){const url=URL.createObjectURL(new Blob([report],{type:'text/plain'}));const link=document.createElement('a');link.href=url;link.download='causenviq-'+incident().id+'-review.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);state.notice='Report download requested.';render();}
 if(action==='post'&&state.reviewed&&!state.posting&&a.hypotheses[0]&&state.checks.length===a.hypotheses[0].checks.length){
  if(state.mode==='demo'){state.notice='Demo review recorded locally. No Jira comment or infrastructure change was made.';render();return;}
  state.posting=true;state.error='';render();
  try{const result=await postReview(incident().id,report);state.notice='Jira comment posted'+(result.id?' (ID '+result.id+')':'')+'. No infrastructure change executed.';state.reviewed=false;}
  catch(err){state.error='Comment not confirmed: '+err.message+'. Check Jira before retrying.';}
  finally{state.posting=false;render();}
 }
});
app.addEventListener('change',e=>{
 const t=e.target;
 if(state.posting)return;
 if(t.id==='scenario'){chooseScenario(t.value);render();}
 else if(t.id==='filter'){state.filter=t.value;render();}
 else if(t.matches('[data-include]')){t.checked?state.excluded.delete(t.dataset.include):state.excluded.add(t.dataset.include);state.selected=null;resetReview();render();}
 else if(t.matches('[data-check]')){const index=Number(t.dataset.check);state.checks=t.checked?[...new Set([...state.checks,index])]:state.checks.filter(x=>x!==index);state.reviewed=false;state.notice='';render();}
 else if(t.id==='approval'){state.reviewed=t.checked;state.notice='';render();}
});
app.addEventListener('input',e=>{
 if(e.target.id==='search'){
  state.query=e.target.value;const pos=e.target.selectionStart;
  render();const t=document.getElementById('search');t.focus();t.setSelectionRange(pos,pos);
 }
});
render();
if(!preview)live();
