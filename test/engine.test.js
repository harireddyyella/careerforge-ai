import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,example,normalize,analyze,assist,keywords} from '../public/engine.js';
test('empty draft has zero readiness',()=>assert.equal(analyze(blank).score,0));
test('fictional example satisfies core checklist',()=>assert.equal(analyze(example).score,100));
test('job keyword comparison is approximate and deterministic',()=>{
  const result=analyze({...example,job:'Docker Kubernetes Python'});
  assert.equal(result.match,67);assert.deepEqual(result.missing,['kubernetes']);
});
test('invalid input is normalized and bounded',()=>{assert.equal(normalize(null).name,'');assert.equal(normalize({name:'a'.repeat(15000)}).name.length,12000);assert.equal(normalize({name:3}).name,'');});
test('helper does not invent employers, education or skill claims',()=>{const output=assist({...blank,role:'Engineer',skills:'Linux'});assert.match(output,/Engineer/);assert.match(output,/Linux/);assert.doesNotMatch(output,/AWS|company|degree/i);});
test('cover letter uses supplied name and role',()=>assert.match(assist({...blank,name:'Sam',role:'Analyst'},'cover'),/Sincerely,\nSam/));
test('keyword extraction removes common words',()=>assert.deepEqual(keywords('the Docker and docker in Python'),['docker','python']));
