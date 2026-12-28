const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(require('node:path').join(__dirname,'..','don-czf-retired.js'),'utf8');
const run=async({locked=false,current=true,active=true,owner='account',hasLocks=true}={})=>{
 const data={cash:123,ledger:[{id:'saved'}]},calls=[],events={};
 const runtime={isCurrent:()=>current,wasActive:()=>active,off:()=>{calls.push('off');active=false},load:()=>data};
 const root={__pcPaperContext:()=>({owner}),PusulaPaperRuntime:{ready:fn=>fn(),create:id=>{assert.equal(id,'don-czf');return runtime}},navigator:hasLocks?{locks:{request:(key,opts,fn)=>{assert.equal(key,'pusula-paper-runtime:don-czf');assert.deepEqual(JSON.parse(JSON.stringify(opts)),{ifAvailable:true});return Promise.resolve(fn(locked?null:{}))}}}:{},addEventListener:(name,fn)=>{events[name]=fn}};
 vm.runInNewContext(code,root);await Promise.resolve();
 assert.deepEqual(data,{cash:123,ledger:[{id:'saved'}]});return{calls,events,data};
};
test('retirement disables only DÖN-CZF intent under its own available lock',async()=>assert.deepEqual((await run()).calls,['off']));
test('retirement does not overwrite another tab or wrong account',async()=>{assert.deepEqual((await run({locked:true})).calls,[]);assert.deepEqual((await run({current:false})).calls,[]);assert.deepEqual((await run({active:false})).calls,[]);});
test('guest without browser lock can disable local intent, signed account cannot',async()=>{assert.deepEqual((await run({owner:null,hasLocks:false})).calls,['off']);assert.deepEqual((await run({hasLocks:false})).calls,[]);});
