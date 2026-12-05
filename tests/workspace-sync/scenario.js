(async()=>{
  const check=(ok,message)=>{if(!ok) throw Error(message);};
  const wait=async(test,message)=>{
    for(let i=0;i<180;i++) {
      if(test()) return;
      await new Promise(resolve=>setTimeout(resolve,35));
    }
    throw Error(message+' · '+workspaceSyncStatus.textContent);
  };
  try {
    await initialChartReady;
    workspaceEndpoint='https://workspace.test';
    window.confirm=()=>true;
    let available=true, peers=1;
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>available});
    const versions=JSON.parse(sessionStorage.getItem(workspaceFixtureKey+'-server')||'[]');
    const push=data=>{
      versions.unshift({revision:(versions[0]?.revision||0)+1,at:Date.now(),data:structuredClone(data)});
      sessionStorage.setItem(workspaceFixtureKey+'-server',JSON.stringify(versions));
      return {...versions[0],devices:peers};
    };
    const browserFetch=window.fetch, requests=[];
    window.fetch=async(input,options)=>{
      if(!String(input).startsWith(workspaceEndpoint)) return browserFetch(input,options);
      check(/^Bearer [a-f0-9]{64}$/.test(options.headers.Authorization),'Missing private device credential');
      const params=JSON.parse(options.body);
      requests.push(params);
      const head=versions[0], {action,revision}=params;
      if(action==='create') return Response.json(head||push(params.data));
      if(action==='invite') return Response.json({code:'b'.repeat(48),expires:Date.now()+300000});
      if(action==='get') return Response.json({...head,devices:peers,...(revision===head.revision?{data:undefined}:{})});
      if(action==='history') return Response.json({versions:versions.map(({revision,at})=>({revision,at}))});
      if(action==='leave') return Response.json({ok:true});
      if(revision!==head.revision) return Response.json({error:'Başka bir sürüm var.'},{status:409});
      if(action==='save') return Response.json(push(params.data));
      if(action==='restore') return Response.json(push(versions.find(item=>item.revision===params.version).data));
      throw Error('Unexpected workspace command '+action);
    };

    $('#chartPresetBtn').click();
    workspaceSyncCard.open=true;
    if(workspaceFixtureReloaded) {
      check(workspaceLink.revision===4,'Connected revision did not survive reload');
      check(readChartPresets().length===1 && state.favLists[0].pairs.join(',')==='BTCUSDT','Restore did not survive reload');
      $('#workspaceSyncLeave').click();
      await wait(()=>!workspaceLink&&!workspaceBusy,'Workspace could not be detached');
      check(readChartPresets()[0].name==='Ortak' && state.favLists[0].pairs[0]==='BTCUSDT','Detach removed local records');
      sessionStorage.removeItem(workspaceFixtureKey);
      document.documentElement.dataset.perfResult='PASS Connected layout, invitation, offline merge, conflict copy, restoration, reload, detach';
      return;
    }

    $('#workspaceSyncCreate').click();
    await wait(()=>workspaceLink?.revision===1&&!workspaceBusy,'Initial workspace did not connect');
    check(versions[0].data.layouts[0].name==='Ortak','Initial named layout was not uploaded');
    $('#workspaceSyncInvite').click();
    await wait(()=>!$('#workspaceSyncInviteBox').hidden&&!workspaceBusy,'Invite did not appear');
    check($('#workspaceSyncCode').textContent.length===81,'Invite code has the wrong structure');
    const dialog=presetDialog.getBoundingClientRect();
    const field=workspaceSyncCard.getBoundingClientRect();
    check(field.left>=dialog.left && field.right<=dialog.right,'Workspace toolbar overflowed the dialog');

    available=false;
    window.dispatchEvent(new Event('offline'));
    state.favLists[0].pairs.push('ETHUSDT');
    saveState();
    const record=readChartPresets()[0];
    writeChartPreset(chartPresetKey(record),{...record,snapshot:{...record.snapshot,tfKey:'1G'},updatedAt:2});
    state.drawWorkspaces[chartPresetKey(record)]={BTCUSDT:[{id:'offline-line',type:'hline',p1:{t:Date.now(),price:54000}}]};
    saveState();
    const requestCount=requests.length;
    await synchronizeWorkspace();
    check(requests.length===requestCount && workspaceSyncStatus.textContent.includes('Çevrimdışı'),'Offline changes attempted a network write');
    const remote=structuredClone(versions[0].data);
    remote.layouts[0].snapshot.tfKey='30d';
    remote.layouts[0].updatedAt=3;
    remote.lists[0].pairs.push('SOLUSDT');
    push(remote);
    peers=2;
    available=true;
    window.dispatchEvent(new Event('online'));
    await wait(()=>workspaceLink?.revision===3&&!workspaceBusy,'Reconnection did not reconcile the new server revision');
    const records=readChartPresets();
    check(records.find(item=>item.name==='Ortak').snapshot.tfKey==='30d','Remote version of the conflict was lost');
    const localCopy=records.find(item=>item.name==='Ortak (yerel)');
    check(localCopy.snapshot.tfKey==='1G','Local version of the conflict was lost');
    check(state.drawWorkspaces[chartPresetKey(localCopy)].BTCUSDT[0].id==='offline-line','A drawing edited offline was lost');
    check(versions[0].data.layouts.find(item=>item.name===localCopy.name).drawings.BTCUSDT.length===1,'Offline drawing was not uploaded');
    const base=versions[0].data, localOnly=structuredClone(base);
    localOnly.lists[0].pairs=localOnly.lists[0].pairs.filter(pair=>pair!=='ETHUSDT');
    check(!mergeWorkspaces(base,localOnly,base).data.lists[0].pairs.includes('ETHUSDT'),'An offline deletion returned during merge');
    check(state.favLists[0].pairs.join(',')==='BTCUSDT,SOLUSDT,ETHUSDT','Concurrent watchlist edits did not merge');
    check(versions[0].data.lists[0].pairs.length===3,'Merged list was not uploaded');

    $('#workspaceSyncVersions').click();
    await wait(()=>!$('#workspaceSyncHistory').hidden&&!workspaceBusy,'Version history did not load');
    $('#workspaceSyncHistory [data-workspace-version="1"]').click();
    await wait(()=>workspaceLink?.revision===4&&!workspaceBusy,'An older version did not restore as a new version');
    check(versions[1].revision===3 && versions[1].data.layouts.length===2,'Restore erased the previous version');
    check(readChartPresets().length===1 && state.favLists[0].pairs.length===1,'Restored records did not appear in the app');
    sessionStorage.setItem(workspaceFixtureKey,'reload');
    location.reload();
  } catch(error) {document.documentElement.dataset.perfResult='FAIL '+error.stack;}
})();
