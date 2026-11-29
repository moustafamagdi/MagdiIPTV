import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const store=new Map(),nodes={'catalog-order':{},'catalog-order-wrap':{},'catalog-order-note':{}};
const ctx={strings:{en:{},ar:{}},mode:'xtream',tab:'vod',source:'account',language:'en',items:[],t:k=>k,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},$:id=>nodes[id],EmbeddedSelects:{refresh(){}},filter(){}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('app/src/main/assets/www/catalog_order.js','utf8')+';globalThis.order=CatalogOrder;',ctx);
const o=ctx.order;
test('dates normalize seconds, milliseconds and ISO without substituting modification date',()=>{assert.equal(o.added({added:'1700000000'}),1700000000000);assert.equal(o.added({added:1700000000000}),1700000000000);assert.equal(o.added({date_added:'2024-01-01'}),Date.parse('2024-01-01'));assert.equal(o.added({last_modified:'1700000000',year:'2025'}),0);});
test('newest first; unknown dates stable; source untouched',()=>{const rows=[{name:'a',added:0},{name:'b',added:2},{name:'c',added:4},{name:'d',added:0}];assert.equal(o.sort(rows,'added','en').map(r=>r.name).join(','),'c,b,a,d');assert.equal(rows.map(r=>r.name).join(','),'a,b,c,d');assert.equal(o.sort(rows,'provider','en').map(r=>r.name).join(','),'a,b,c,d');});
test('name and year ordering',()=>{assert.equal(o.sort([{name:'Episode 10'},{name:'Episode 2'}],'name','en')[0].name,'Episode 2');assert.equal(o.sort([{year:''},{year:'2020-01-01'},{year:'2025'}],'year','en')[0].year,'2025');});
test('preferences are separate per section and excluded from live/recent',()=>{assert.equal(o.selection(),'added');o.sync();nodes['catalog-order'].value='name';nodes['catalog-order'].onchange();assert.equal(o.selection(),'name');ctx.tab='series';assert.equal(o.selection(),'added');ctx.tab='recent';assert.equal(o.selection(),'provider');o.sync();assert.equal(nodes['catalog-order-wrap'].hidden,true);ctx.tab='live';assert.equal(o.selection(),'provider');});

test('updates sort descending without pretending to be additions',()=>{assert.equal(o.updated({last_modified:'1700000000'}),1700000000000);assert.equal(o.sort([{name:'old',updated:1},{name:'new',updated:3}],'updated','en')[0].name,'new');});
