import test from 'node:test';
import assert from 'node:assert/strict';
import {templates, templateById, sectionOrder, primarySections, supportingSections} from '../public/templates.js';
import {normalize} from '../public/engine.js';
const sections=['summary','skills','experience','projects','education','certifications'].sort();
test('template library includes 16 unique designs and examples',()=>{
  assert.equal(templates.length,16);
  assert.equal(new Set(templates.map(t=>t.id)).size,16);
  assert.equal(new Set(templates.map(t=>t.example.role)).size,16);
  assert.equal(templates.filter(t=>t.category==='Single column').length,12);
  assert.equal(templates.filter(t=>t.category==='Two column').length,4);
  for(const t of templates){
    assert.equal(templateById(t.id),t);
    const data=normalize(t.example);
    for(const k of ['name','role','summary','skills','education']) assert.ok(data[k],t.id+': '+k);
    assert.match(data.email,/@example\.com$/);
    assert.match(t.color,/^#[0-9a-f]{6}$/i);
    assert.deepEqual([...sectionOrder(t.id)].sort(),sections);
  }
  assert.deepEqual([...primarySections,...supportingSections].sort(),sections);
  assert.equal(templateById('unknown').id,'classic');
});
