'use strict';
Object.assign(strings.en,{sortBy:'Sort by',sortAdded:'Recently added',sortName:'Name',sortYear:'Production year',sortProvider:'Provider order'});
Object.assign(strings.ar,{sortBy:'ترتيب حسب',sortAdded:'الأحدث إضافةً',sortName:'الاسم',sortYear:'سنة الإنتاج',sortProvider:'ترتيب المزود'});
const CatalogOrder=(()=>{
 const modes=['added','name','year','provider'];
 function timestamp(value){if(value===null||value===undefined||value==='')return 0;const n=Number(value);if(Number.isFinite(n)&&n>100000000)return n<100000000000?n*1000:n;if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}/.test(value)){const d=Date.parse(value);return Number.isFinite(d)?d:0;}return 0;}
 // last_modified is not an addition date; never substitute it or a release year.
 function added(row){return timestamp(row.added)||timestamp(row.date_added)||0;}
 function sort(rows,mode,locale){const copy=rows.slice();if(mode==='name'){const collator=new Intl.Collator(locale,{numeric:true,sensitivity:'base'});copy.sort((a,b)=>collator.compare(a.name,b.name));}else if(mode==='added')copy.sort((a,b)=>(b.added||0)-(a.added||0));else if(mode==='year'){const year=r=>Number(String(r.year||'').match(/^\d{4}/)?.[0]||0);copy.sort((a,b)=>year(b)-year(a));}return copy;}
 function enabled(){return mode==='xtream'&&['vod','series'].includes(tab)&&source!=='offline';}
 function selection(){if(!enabled())return 'provider';try{const saved=localStorage.getItem('catalogOrder:'+tab);return modes.includes(saved)?saved:'added';}catch{return 'added';}}
 function sync(){const select=$('catalog-order');$('catalog-order-wrap').hidden=!enabled();select.value=selection();select.onchange=()=>{try{localStorage.setItem('catalogOrder:'+tab,select.value);}catch{}filter();};EmbeddedSelects.refresh();}
 return {added,sort,selection,sync};
})();
