// Only bundled into the Forge build. Browser preview never calls these APIs.
import {view,requestJira} from '@forge/bridge';
const FIELDS='summary,description,labels,project,status,updated,issuetype';
async function get(path,options){const r=await requestJira(path,options);if(!r.ok)throw Error('Jira returned HTTP '+r.status);return r.json();}
export async function loadJira(normalize,rank){
 const context=await view.getContext();
 const key=context.extension?.issue?.key;
 if(!key||!(/^[A-Z][A-Z0-9_]*-\d+$/i.test(key)))throw Error('Open Causenviq inside a Jira issue.');
 const issue=await get('/rest/api/3/issue/'+encodeURIComponent(key)+'?fields='+FIELDS);
 const project=issue.fields?.project?.key;
 if(!project||!(/^[A-Z][A-Z0-9_]*$/i.test(project)))throw Error('No valid project key.');
 const current=normalize(issue),items=[];
 let page,token;
 for(let i=0;i<2;i++){
  const p=new URLSearchParams({jql:'project = "'+project+'" ORDER BY updated DESC',fields:FIELDS,maxResults:'50'});
  if(token)p.set('nextPageToken',token);
  page=await get('/rest/api/3/search/jql?'+p.toString());
  items.push(...(page.issues||[]));token=page.nextPageToken;
  if(!token||page.isLast)break;
 }
 const unique=[...new Map(items.map(x=>[x.key,x])).values()];
 const related=rank(current,unique.map(normalize));
 return {records:[current,...related.map(x=>x.record)],related,scanned:unique.length};
}
export async function postReview(issueKey,body){
 if(!/^[A-Z][A-Z0-9_]*-\d+$/i.test(issueKey))throw Error('Invalid issue key.');
 const content=body.split('\n').map(line=>({type:'paragraph',content:line?[{type:'text',text:line}]:[]}));
 return get('/rest/api/3/issue/'+encodeURIComponent(issueKey)+'/comment',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({body:{type:'doc',version:1,content}})});
}
