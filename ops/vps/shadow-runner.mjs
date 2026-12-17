// Isolated 48-hour price observation on the VPS. Run as one dedicated systemd service.
import {readFile,rename,writeFile} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {observePilot,pilotQuotes,seedPilotRows,PILOT_DURATION,PILOT_INTERVAL} from '../../cloudflare/exit-pilot.mjs';
const terminalErrors=new Set([401,403,418,429,451]);

export function newRun(journal,at) {
  const rows=seedPilotRows(journal);
  if(!rows.length)throw Error('Seed contains no eligible open USD-M Test Et rows.');
  return {state:'running',startedAt:at,until:at+PILOT_DURATION,rows,polls:0,lastPollAt:null,lastValidAt:null,lastStatus:null};
}
export function stepRun(state,source,now) {
  if(state.state!=='running')return state;
  if(now>=state.until)return {...state,state:'complete',endedAt:state.until};
  const next=observePilot(state,source,now);
  return terminalErrors.has(source.status)?{...next,state:'source-denied',endedAt:now}:next;
}

async function main(seedPath,statusPath) {
  if(!seedPath || !statusPath || resolve(seedPath)===resolve(statusPath))throw Error('Provide separate private seed and result JSON files.');
  let state;
  try{state=JSON.parse(await readFile(statusPath,'utf8'));}catch(e){
    if(e.code!=='ENOENT')throw e;
    state=newRun(JSON.parse(await readFile(seedPath,'utf8')),Date.now());
    await writeFile(statusPath,JSON.stringify(state)+'\n',{flag:'wx',mode:0o600});
  }
  const cancellation=new AbortController();
  for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>cancellation.abort());
  async function save(state) {
    const pending=statusPath+'.pending';
    await writeFile(pending,JSON.stringify(state)+'\n',{mode:0o600});
    await rename(pending,statusPath);
  }
  while(state.state==='running' && !cancellation.signal.aborted){
    const now=Date.now(), due=(state.lastPollAt??0)+PILOT_INTERVAL;
    if(now>=state.until){state=stepRun(state,null,now);await save(state);break;}
    if(due>now){
      await pause(Math.min(state.until,due)-now,undefined,{signal:cancellation.signal}).catch(error=>{
        if(error.name!=='AbortError')throw error;
      });
      continue;
    }
    const quotes=await pilotQuotes();
    state=stepRun(state,quotes,Date.now());
    await save(state);
    // Keep only aggregate operational metadata in service logs.
    console.log(JSON.stringify({state:state.state,samples:state.polls,lastValidAt:state.lastValidAt,http:state.lastStatus}));
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  main(process.argv[2],process.argv[3]).catch(error=>{console.error(error.message);process.exitCode=1;});
