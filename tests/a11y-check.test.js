'use strict';const{describe,it}=require('node:test'),assert=require('node:assert/strict');
const{checkHtml,RULES}=require('../src/index');
describe('a11y-check',()=>{
it('should detect missing alt',()=>{const r=checkHtml('<img src="x.png">');assert.ok(r.some(i=>i.rule==='img-alt'))});
it('should pass with alt',()=>{const r=checkHtml('<img src="x.png" alt="photo">');assert.ok(!r.some(i=>i.rule==='img-alt'))});
it('should detect missing lang',()=>{const r=checkHtml('<html><body></body></html>');assert.ok(r.some(i=>i.rule==='html-lang'))});
it('should pass with lang',()=>{const r=checkHtml('<html lang="en"><body></body></html>');assert.ok(!r.some(i=>i.rule==='html-lang'))});
it('should detect heading skip',()=>{const r=checkHtml('<h1>A</h1><h3>B</h3>');assert.ok(r.some(i=>i.rule==='heading-order'))});
it('should detect empty links',()=>{const r=checkHtml('<a href="/"></a>');assert.ok(r.some(i=>i.rule==='link-text'))});
it('should have rules',()=>{assert.ok(RULES.length>=5)});
});