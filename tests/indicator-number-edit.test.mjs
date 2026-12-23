import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import test from 'node:test';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('function applyIndicatorFieldChange(event)'),html.indexOf("$('#indForm').addEventListener('click'"));
function harness(field,initial){
 let value=initial,previews=0,sets=0;
 const c={indicatorSession:{fields:[field]},ALL_TFS:[],activeIndicatorStyle:null,indicatorStylePopoverBody:{contains:()=>false},readIndicatorSetting:()=>value,writeIndicatorSetting:(_f,v)=>{value=v},previewIndicatorSession:()=>{previews++},pineLibColor:v=>({opacity:typeof v==='object'?v.opacity:30}),PusulaPine:{rgba:(hex,transparency)=>({hex,opacity:100-transparency})}};
 vm.createContext(c);vm.runInContext(source,c);
 let raw=String(initial);
 const control={dataset:{indField:'0'},type:'number',closest:()=>control,get value(){return raw},set value(v){sets++;raw=String(v)},get valueAsNumber(){return raw===''||raw==='-'||raw==='.'?NaN:Number(raw)}};
 const fire=(s,type='input')=>{raw=s;c.applyIndicatorFieldChange({target:control,type});return {raw,value,previews,sets}};
 return {c,control,fire,read:()=>({raw,value,previews,sets})};
}
test('numeric clear and incomplete edits preserve the text and last valid preview',()=>{
 const h=harness({type:'int',min:15,max:180},45);
 assert.deepEqual(h.fire(''),{raw:'',value:45,previews:0,sets:0});
 assert.deepEqual(h.fire('3'),{raw:'3',value:45,previews:0,sets:0});
 assert.deepEqual(h.fire('30'),{raw:'30',value:30,previews:1,sets:0});
 assert.equal(h.fire('','change').raw,'30');
 assert.equal(h.fire('4','change').value,15);
 assert.equal(h.read().raw,'15');
});
test('integer and float text is never rewritten while typing; bounds enforced on commit',()=>{
 const h=harness({type:'float',min:-10,max:10},1.25);
 assert.equal(h.fire('-').raw,'-');
 assert.equal(h.fire('-0.25').value,-0.25);
 assert.equal(h.fire('12').raw,'12');
 assert.equal(h.read().value,-0.25);
 assert.equal(h.fire('12','change').value,10);
 const i=harness({type:'int',min:1,max:30},3);
 assert.equal(i.fire('1.5').value,3);assert.equal(i.fire('1.5','change').value,2);
});
test('stepper accepts empty text and normalizes only on change',()=>{
 const h=harness({type:'int',min:50,max:1000,step:50,stepper:true},250);
 assert.equal(h.fire('').raw,'');
 assert.equal(h.fire('125').value,250);
 assert.equal(h.fire('125','change').value,150);
 assert.equal(h.read().raw,'150');
});
test('opacity clear preserves prior preview, zero is a valid value, blank commits last setting',()=>{
 const h=harness({type:'color',alpha:true},{hex:'#aabbcc',opacity:30});
 const alpha=h.control;const wrapper={querySelector:s=>s==='[type=color]'?{value:'#aabbcc'}:alpha};
 alpha.closest=s=>s==='.indicator-color'?wrapper:alpha;
 assert.equal(h.fire('').raw,'');
 assert.deepEqual(h.read().value,{hex:'#aabbcc',opacity:30});
 assert.equal(h.fire('0').raw,'0');
 assert.equal(h.read().value.opacity,0);
 assert.equal(h.fire('15').value.opacity,15);
 assert.equal(h.fire('','change').raw,'15');
});
