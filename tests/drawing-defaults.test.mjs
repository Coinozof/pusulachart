import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const clean=x=>JSON.parse(JSON.stringify(x));
const src=html.slice(html.indexOf('function makeDrawStyle(type)'),html.indexOf('function migrateDrawing(o)'));
const create=()=>{
 const state={savedDrawDef:{},_noFillDefV1:false,emoji:'🚀'};
 const DE={TOOL_MAP:{hline:{},rect:{},fibretr:{},text:{openText:true},longpos:{pos:true}},defaultStyle:()=>({color:'#999999',width:1,fill:false,vis:{s:true,m:true,h:true,d:true},levels:[{v:0,c:'#fff',on:true}],text:'',visRange:{h:[1,24]}})};
 const cx=vm.createContext({DE,state,structuredClone,saveState(){}});vm.runInContext(src,cx);return {state,make:cx.makeDrawStyle,remember:cx.rememberDrawingDefaults};
};
test('per-tool remembered defaults are isolated from each other and drawing instances',()=>{
 const {state,make,remember}=create(),drawing={id:'one',type:'fibretr',pts:[{t:5,p:10},{t:6,p:20}],style:make('fibretr')};
 drawing.style.color='#112233';drawing.style.width=4;drawing.style.fill=true;drawing.style.levels[0].c='#333333';drawing.style.vis.h=false;drawing.style.visRange.h=[2,8];drawing.style.text='private';
 remember(drawing);
 const next=make('fibretr');assert.equal(next.color,'#112233');assert.equal(next.width,4);assert.equal(next.fill,true);assert.equal(next.levels[0].c,'#333333');assert.equal(next.vis.h,false);assert.deepEqual(clean(next.visRange.h),[2,8]);assert.equal(next.text,'');
 assert.equal(make('rect').width,1);assert.equal(make('hline').color,'#999999');
 drawing.style.levels[0].c='#444444';next.levels[0].c='#555555';next.visRange.h[0]=10;assert.equal(make('fibretr').levels[0].c,'#333333');assert.equal(make('fibretr').visRange.h[0],2);assert.ok(!('pts' in state.savedDrawDef.fibretr));
});
test('auto defaults never copy an individual drawing position ticket or text',()=>{
 const {state,make,remember}=create();const d={type:'longpos',style:{...make('longpos'),qty:123,leverage:25,positionSizing:{track:true,mode:'qty',qty:123},text:'trade',color:'#aa2233'}};remember(d);
 assert.equal(make('longpos').color,'#aa2233');for(const k of ['qty','positionSizing','leverage'])assert.equal(state.savedDrawDef.longpos[k],undefined);
 remember({type:'text',style:{...make('text'),text:'personal label',fontSize:19}});assert.equal(make('text').text,'');assert.equal(make('text').fontSize,19);
});
test('only successful confirm saves automatic defaults; remote in-place updates include per-tool defaults',()=>{
 const ok=html.slice(html.indexOf("$('#drawSetOk').onclick ="),html.indexOf("$('#drawSetClose').onclick ="));
 assert.ok(ok.indexOf('!savePositionTicket(drawing)')<ok.indexOf('rememberDrawingDefaults(drawing)'));
 assert.ok(ok.indexOf('rememberDrawingDefaults(drawing)')<ok.indexOf('commitDrawingChanges()'));
 const cancel=html.slice(html.indexOf("$('#drawSetClose').onclick ="),html.indexOf('renderLeftTools();',html.indexOf("$('#drawSetClose').onclick =")));
 assert.ok(!cancel.includes('rememberDrawingDefaults'));
 assert.match(html,/const remoteChartFields=new Set\([\s\S]*?'savedDrawDef'/);
 assert.match(html,/savedDrawDef: \{\}, drawTemplates: \{\}, _noFillDefV1: false/); // restore the migration marker instead of clearing fill after reload
});
