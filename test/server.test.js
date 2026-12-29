import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {makeHandler} from '../server.js';
async function call(handler,url,{method='GET',body,headers={}}={}){
  const req=Readable.from(body===undefined?[]:[Buffer.from(JSON.stringify(body))]);
  req.url=url;req.method=method;req.headers={...(body===undefined?{}:{'content-type':'application/json'}),...headers};
  const result={headers:{},status:200,body:''};
  const res={setHeader(k,v){result.headers[k]=v;},writeHead(status,headers){result.status=status;Object.assign(result.headers,headers);},end(data){result.body=data?.toString()||'';}};
  await handler(req,res);
  return {...result,json:()=>JSON.parse(result.body)};
}
test('HTTP handler: health, assets, API and missing paths',async ()=>{
  const handler=makeHandler({modelName:''});
  const send=(path,body)=>call(handler,path,{method:'POST',body});
  assert.deepEqual((await call(handler,'/health')).json(),{status:'ok'});
  const html=await call(handler,'/');assert.equal(html.status,200);assert.match(html.body,/CareerForge AI/);
  assert.equal((await call(handler,'/styles.css')).status,200);
  assert.equal((await call(handler,'/templates.js?v=2')).status,200);
  assert.equal((await call(handler,'/missing')).status,404);
  const draft=(await send('/api/assist',{kind:'summary',resume:{role:'Developer',skills:'Git'}})).json();
  assert.equal(draft.mode,'offline');assert.match(draft.text,/Git/);
  assert.equal((await send('/api/assist',{kind:'summary',useModel:true})).status,503);
  assert.equal((await send('/api/assist',{kind:'bad'})).status,400);
  assert.equal((await send('/api/analyze',{resume:{}})).json().score,0);
});
test('Ollama adapter invokes configured model and excludes contact fields',async ()=>{
  const handler=makeHandler({modelName:'test-model',fetchModel:async (url,opts)=>{
    assert.equal(url.pathname,'/api/generate');
    const body=JSON.parse(opts.body);
    assert.equal(body.model,'test-model');
    assert.match(body.prompt,/Git/);
    assert.doesNotMatch(body.prompt,/private@example.com|Private Name|9999999999/);
    return {ok:true,json:async()=>({response:'Candidate with Git skills.'})};
  }});
  const result=await call(handler,'/api/assist',{method:'POST',body:{kind:'summary',useModel:true,resume:{role:'Developer',skills:'Git',name:'Private Name',email:'private@example.com',phone:'9999999999'}}});
  assert.deepEqual(result.json(),{text:'Candidate with Git skills.',mode:'ollama'});
});
test('unavailable Ollama returns useful error',async ()=>{
  const handler=makeHandler({modelName:'test',fetchModel:async()=>{throw Error('offline');}});
  const result=await call(handler,'/api/assist',{method:'POST',body:{kind:'summary',useModel:true,resume:{role:'Engineer'}}});
  assert.equal(result.status,503);assert.match(result.json().error,/unavailable/);
});
