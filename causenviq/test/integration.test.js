import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeIssue,rankRelated} from '../src/core.js';
import {analyze} from '../src/index.js';
const source=fs.readFileSync(new URL('../ui/bridge.js',import.meta.url),'utf8').replace("import {view,requestJira} from '@forge/bridge';","const {view,requestJira}=globalThis.mockJira;");
const bridge=await (async()=>{
 globalThis.mockJira={view:{getContext:async()=>({extension:{issue:{key:'CVQ-10'}}})},requestJira:(...args)=>globalThis.request(...args)};
 return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
})();
const issue=(key,summary)=>({key,fields:{summary,project:{key:'CVQ'}}});
const ok=x=>({ok:true,json:async()=>x});
test('Simulated Jira read, pagination, de-duplication and matching',async()=>{
 let calls=0;
 globalThis.request=async path=>{
 calls++;
 if(path.includes('/issue/'))return ok(issue('CVQ-10','OSPF failure campus'));
 const related=issue('CVQ-11','campus firewall ACL changed');
 return ok(path.includes('nextPageToken=')?{issues:[related,issue('CVQ-12','Toner refill')],isLast:true}:{issues:[related],nextPageToken:'more'});
 };
 const result=await bridge.loadJira(normalizeIssue,rankRelated);
 assert.equal(calls,3);assert.deepEqual(result.records.map(r=>r.id),['CVQ-10','CVQ-11']);
});
test('Simulated Jira permission denial is surfaced',async()=>{
 globalThis.request=async()=>({ok:false,status:403});
 await assert.rejects(bridge.loadJira(normalizeIssue,rankRelated),/403/);
});
test('Simulated Jira comment uses selected issue and ADF',async()=>{
 globalThis.request=async(path,opts)=>{
 assert.equal(path,'/rest/api/3/issue/CVQ-10/comment');assert.equal(opts.method,'POST');
 assert.equal(JSON.parse(opts.body).body.content[0].content[0].text,'Test note');return ok({id:77});
 };
 assert.equal((await bridge.postReview('CVQ-10','Test note')).id,77);
});
test('Rovo action maps supplied Jira keys to a configuration hypothesis',()=>{
 const result=JSON.parse(analyze({evidence:'CVQ-10: OSPF adjacency failure\nCVQ-11: Firewall ACL changed'}));
 assert.equal(result.hypotheses[0].id,'config');assert.equal(result.hypotheses[0].sourceCount,2);
});
