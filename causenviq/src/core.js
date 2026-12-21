// Causenviq: transparent, deterministic evidence correlation; not a probability model.
export function plain(value) {
  if(typeof value==='string') return value;
  if(!value || typeof value!=='object') return '';
  return [value.text,...(Array.isArray(value.content)?value.content.map(plain):[])].filter(Boolean).join(' ');
}
const words = new Set('this that with from have were will your issue after before network incident service change team when into been about their current user ticket reported observed'.split(' '));
const tokenize = value => new Set((String(value).toLowerCase().match(/[a-z0-9][a-z0-9-]{2,}/g)||[]).filter(x=>!words.has(x)));
export function normalizeIssue(issue){
 const f=issue.fields||{};
 return {id:String(issue.key||'UNKNOWN'),title:String(f.summary||'Untitled issue'),detail:plain(f.description).slice(0,14000),type:f.issuetype?.name||'Jira issue',time:null,updated:f.updated||null,labels:f.labels||[]};
}
function all(e){return [e.title,e.detail,...(e.labels||[])].join(' ');}
export function rankRelated(current,candidates,limit=12){
 const a=tokenize(all(current));
 return candidates.filter(x=>x.id!==current.id).map(record=>{
  const b=tokenize(all(record)),matches=[...a].filter(t=>b.has(t));
  return {record,matches,score:matches.length/Math.max(1,Math.sqrt(a.size*b.size))};
 }).filter(x=>x.matches.length>0).sort((a,b)=>b.score-a.score||a.record.id.localeCompare(b.record.id)).slice(0,limit);
}
const rules=[
 {id:'config',name:'Configuration regression',category:'NETWORK',support:[
 ['Recent configuration change',/\b(?:acl|firewall|routing|configuration|policy|maintenance)\b.{0,65}\b(?:change|changed|modified|updated|deployed|maintenance|revision)\b|\b(?:change|modified|updated|deployed)\b.{0,60}\b(?:acl|firewall|routing|configuration|policy)\b/i,3],
 ['Routing adjacency or reachability failure',/ospf.{0,50}(?:down|failure|lost|flap)|bgp.{0,45}(?:down|withdraw|failure)|unreachable|packet loss/i,2],
 ['Comparable historical regression',/previous.{0,70}(?:acl|config|policy)|similar.{0,50}(?:acl|config|policy)|historical.{0,50}(?:acl|config|policy)/i,2]],
 against:[['No configuration change found',/no (?:recent |authorized )?(?:configuration|policy|acl) change|configuration unchanged/i,3],['Physical fault confirmed',/confirmed (?:fiber cut|cable fault|optic failure)/i,2]],
 checks:['Compare the approved change diff with the last working configuration.','Check adjacency, affected VLANs, and firewall counters using authorized read-only access.','Confirm the change timestamp precedes the first observed failure.']},
 {id:'physical',name:'Link-layer disruption',category:'NETWORK',support:[
 ['Interface or uplink failure',/\b(?:link|interface|uplink)\s+(?:is\s+)?down\b|loss of signal|fiber cut/i,3],
 ['Physical errors',/crc errors?|optic failure|cable fault|loss of signal/i,3],
 ['Routing instability',/ospf.{0,40}(?:down|lost|failure)|bgp.{0,40}(?:down|failure)|packet loss/i,1]],
 against:[['Links reported healthy',/links? (?:are )?(?:up|healthy)|interfaces? (?:are )?up|no crc errors|optics normal/i,3]],
 checks:['Review link state, optical diagnostics and error counters.','Compare redundant paths and physical alarm timestamps.','Confirm the affected devices share the suspect path.']},
 {id:'identity',name:'Possible unauthorized access incident',category:'SECURITY',support:[
 ['Authentication anomalies',/failed (?:logins?|authentication)|authentication failure|brute.force|password spray/i,3],
 ['Privileged target',/\badmin\b|privileged account|administrator|privilege escalation/i,2],
 ['Unusual source or session',/unexpected location|unusual source|unknown device|impossible travel|unexpected session/i,2]],
 against:[['No successful unauthorized login reported',/no successful unauthorized (?:login|access)|no successful login|no confirmed compromise|all attempts blocked/i,2],['Known approved activity',/confirmed authorized activity|approved identity test|approved penetration test/i,3]],
 checks:['Correlate authentication and MFA outcomes for the affected identity.','Verify the origin and whether any unauthorized session succeeded.','Escalate to the SOC if evidence warrants; do not assume compromise.']},
 {id:'dns',name:'DNS or service dependency failure',category:'SERVICE',support:[
 ['Resolver failure',/dns.{0,55}(?:timeout|failure|unreachable|error)|nxdomain|resolver.{0,30}timeout/i,3],
 ['Application connectivity failure',/application.{0,55}(?:unreachable|timeout|failure)|service unavailable|connection refused/i,2],
 ['Resolver change',/resolver.{0,45}(?:change|maintenance|updated)|dns.{0,40}(?:change|maintenance|updated)/i,2]],
 against:[['DNS healthy',/dns resolution (?:normal|healthy|successful)|resolver healthy|dns tests passed/i,3]],
 checks:['Compare DNS resolution from affected and unaffected clients.','Check resolver status, recent changes and upstream dependencies.','Validate application health independently of DNS.']},
 {id:'malware',name:'Possible endpoint compromise',category:'SECURITY',support:[
 ['Endpoint alert',/endpoint alert|edr alert|malware detected|suspicious process/i,3],
 ['Unexpected persistence or outbound activity',/unexpected outbound|unusual outbound|persistence alert|unknown scheduled task/i,2],
 ['Multiple affected assets',/multiple endpoints|multiple hosts/i,2]],
 against:[['Known authorized software',/confirmed benign|approved software update|false positive confirmed/i,3]],
 checks:['Validate endpoint alert provenance and affected systems.','Review process and outbound connection telemetry with the SOC.','Follow the approved containment procedure only after validation.']}
];
function matchSignal(record,pattern,positive){
 const value=all(record),matches=value.matchAll(new RegExp(pattern.source,pattern.flags.includes('g')?pattern.flags:pattern.flags+'g'));
 for(const match of matches){
   // Simple negation guard: do not count a direct "no CRC errors"/"not observed" as positive evidence.
   // Complex negation and statements about separate assets still require human interpretation.
   const prefix=value.slice(Math.max(0,match.index-32),match.index);
   const suffix=value.slice(match.index+match[0].length,match.index+match[0].length+30);
   if(positive&&(/\b(?:no|not|without|zero)\s+(?:[a-z]+\s+){0,2}$/i.test(prefix)||/^\s+(?:was |were |is |are )?(?:not observed|not detected|not confirmed)/i.test(suffix)))continue;
   const start=Math.max(0,match.index-35),end=Math.min(value.length,match.index+match[0].length+65);
   return value.slice(start,end).trim();
 }
 return null;
}
export function analyze(records){
 const clean=records.slice(0,60).filter(x=>x&&typeof x.id==='string').map(x=>({...x,title:String(x.title||'').slice(0,300),detail:String(x.detail||'').slice(0,14000),labels:Array.isArray(x.labels)?x.labels.map(String):[]}));
 const hypotheses=rules.map(rule=>{
   const scan=(defs,positive)=>defs.flatMap(([label,pattern,weight])=>{
     const matches=clean.flatMap(e=>{const excerpt=matchSignal(e,pattern,positive);return excerpt?[{id:e.id,excerpt}]:[];});
     return matches.length?[{label,weight,sources:matches}]:[];
   });
   const support=scan(rule.support,true),against=scan(rule.against,false);
   const positive=support.reduce((s,x)=>s+x.weight,0),negative=against.reduce((s,x)=>s+x.weight,0);
   const sources=[...new Set(support.flatMap(x=>x.sources.map(y=>y.id)))];
   const score=Math.max(0,positive-negative);
   return {id:rule.id,name:rule.name,category:rule.category,support,against,score,max:rule.support.reduce((s,x)=>s+x[2],0),positive,negative,sourceCount:sources.length,checks:rule.checks,assessment:support.length>=2&&sources.length>=2?'Corroborated indicators':support.length?'Limited indicators':'Insufficient evidence'};
 }).filter(x=>x.support.length).sort((a,b)=>b.score-a.score||b.sourceCount-a.sourceCount||a.name.localeCompare(b.name));
 const timeline=clean.filter(x=>x.time&&Number.isFinite(Date.parse(x.time))).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));
 return {hypotheses,timeline,untimed:clean.filter(x=>!timeline.includes(x)),records:clean,limitations:'Rule-based evidence weights, not probabilities or proof. Repetition of a signal does not increase its weight. Source excerpts require human validation; event timing and causality are not inferred. No infrastructure changes are executed.'};
}
export function parseEvidence(input){
 return String(input||'').slice(0,24000).split(/\r?\n/).filter(s=>s.trim()).slice(0,60).map((line,i)=>{
   const m=line.match(/^\s*([A-Z][A-Z0-9]+-\d+)\s*[:|\-]?\s*(.*)$/);
   return {id:m?.[1]||'EXCERPT-'+(i+1),title:'Provided excerpt',detail:m?.[2]||line,type:'Rovo excerpt',time:null};
 });
}
export function buildReport(analysis,incident,checks=[],mode='demo'){
 const h=analysis.hypotheses[0];
 return [
  'CAUSENVIQ | INCIDENT REVIEW',mode==='demo'?'SYNTHETIC DEMONSTRATION — not a real incident':'JIRA EVIDENCE REVIEW — human validation required',
  'Incident: '+incident.id+' — '+incident.title,
  'Evidence records: '+analysis.records.map(r=>r.id).join(', '),
  '', 'Leading explanation: '+(h?h.name+' ('+h.score+'/'+h.max+' heuristic points; '+h.assessment+')':'Insufficient evidence'),
  ...(h?['Supporting signals:',...h.support.map(s=>'• '+s.label+' ['+s.sources.map(x=>x.id).join(', ')+']'),'Counterevidence:',...(h.against.length?h.against.map(s=>'• '+s.label+' ['+s.sources.map(x=>x.id).join(', ')+']'):['• No matching counterevidence in supplied records; absence is not proof.'])]:[]),
  '', 'Other explanations: '+(analysis.hypotheses.slice(1).map(x=>x.name+' ('+x.score+'/'+x.max+')').join('; ')||'None indicated'),
  '', 'Validation checklist:',...(h?h.checks.map((s,i)=>(checks.includes(i)?'[Reviewed] ':'[Pending] ')+s):['[Pending] Collect independent evidence.']),
  '', analysis.limitations,'No network changes performed.'
 ].join('\n');
}
