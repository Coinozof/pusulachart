(async()=>{
  const key='workspace-fixture-'+new URL(location.href).searchParams.get('width');
  const check=(pass,message)=>{ if (!pass) throw Error(message); };
  const equal=(actual,expected,message)=>check(JSON.stringify(actual)===JSON.stringify(expected),
    message+' ('+JSON.stringify(actual)+')');
  const ids=(symbol=curSym.s)=>drawingsForSymbol(symbol).map(row=>row.id);
  const shown=()=>drawingsOf().map(row=>row.id);
  const record=(name)=>readChartPresets().find(row=>row.name===name);
  const named=(name)=>chartPresetKey({kind:'layout',name});
  const openRecords=()=>{
    if (matchMedia('(max-width: 767px)').matches) {
      $('#mobileChartToolsBtn').click();
      $('[data-mobile-chart-command="save"]').click();
    } else $('#chartPresetBtn').click();
    check(presetDialog.open,'Chart records dialog did not open');
  };
  const openNamed=name=>{
    openRecords();
    const button=[...presetList.querySelectorAll('[data-preset-action="load"]')]
      .find(item=>item.dataset.presetKey===named(name));
    check(button,'Missing chart record '+name);
    button.click();
    check(!presetDialog.open,'Chart record failed to load: '+presetStatus.textContent);
  };
  const saveNamed=name=>{
    openRecords();
    presetName.value=name;
    presetForm.requestSubmit();
    check(record(name),'Failed to save chart record');
    $('#chartPresetClose').click();
  };
  const goHome=()=>{
    openRecords();
    $('#chartWorkspaceHome').click();
    check(!presetDialog.open && state.drawWorkspace==='','Main workspace did not open');
  };
  const drawing=(id,price)=>({id,type:'hline',pts:[{t:bars.at(-1)?.t || Date.now(),p:price}],style:makeDrawStyle('hline')});
  const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const pointer=(type,x,y)=>{
    const rect=cv.getBoundingClientRect();
    cv.dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',isPrimary:true,button:0,
      clientX:rect.left+(L.ox||0)+x,clientY:rect.top+y,bubbles:true,cancelable:true}));
  };
  const importBackup=async (data,applied)=>{
    const input=$('#importJsonFile'), transfer=new DataTransfer();
    transfer.items.add(new File([JSON.stringify(data)],'workspace.json',{type:'application/json'}));
    input.files=transfer.files;
    input.dispatchEvent(new Event('change'));
    const deadline=performance.now()+5000;
    while (!applied() && performance.now()<deadline) await new Promise(r=>setTimeout(r,25));
    check(applied(),'Backup import did not finish');
  };
  try {
    await initialChartReady;
    if (sessionStorage.getItem(key)==='reloaded') {
      equal(state.drawWorkspace,named('Yeni düzen'),'Active workspace lost on reload');
      equal(ids('BTCUSDT'),['old-autosave','named-private'],'BTC drawings lost on reload');
      equal(ids('ETHUSDT'),['eth-old'],'Offscreen symbol lost on reload');
      openNamed('Eski düzen');
      equal(ids(),['old-preset'],'Legacy record stopped opening');
      goHome();
      equal(ids('ETHUSDT'),['eth-old'],'Main workspace lost on reload');
      equal(ids('BTCUSDT'),['old-autosave'],'Main workspace BTC retained an edit from the named layout');
      const legacy={symKey:'ETHUSDT',tfKey:'4s',draw:{ETHUSDT:[
        {id:'legacy-json',type:'hline',p1:{t:Date.now(),price:55100}}
      ]}};
      await importBackup(legacy,()=>curSym.s==='ETHUSDT' && ids().includes('legacy-json'));
      equal(shown(),['legacy-json'],'Legacy JSON did not restore its symbol');
      openNamed('Yeni düzen');
      equal(shown(),['old-autosave','named-private'],'Legacy JSON erased an existing named workspace');
      document.documentElement.dataset.perfResult='PASS drawing workspace, histories, backup, reload';
      return;
    }

    equal(shown(),['btc-old'],'Old-style drawing did not migrate');
    equal(drawingsOf()[0].pts[0].p,54000,'Old-style point price did not migrate');
    await nextFrame();
    setTool('hline');
    const x=L.pw*.5, y=L.mainH*.4;
    pointer('pointerdown',x,y);
    pointer('pointerup',x,y);
    check(shown().length===2,'The horizontal drawing tool did not create a line');
    const created=drawingsOf().at(-1), price=created.pts[0].p;
    pointer('pointerdown',x,y);
    pointer('pointermove',x,y+20);
    check(drawingsOf().at(-1).pts[0].p!==price,'Drag did not preview a moved drawing');
    saveState();
    const onDisk=JSON.parse(localStorage.getItem(CHART_STATE_STORAGE));
    check(onDisk.draw.BTCUSDT.at(-1).pts[0].p===price,'An unfinished drag leaked into persistent state');
    pointer('pointercancel',x,y+20);
    check(drawingsOf().at(-1).pts[0].p===price,'Cancelling a drag did not restore the drawing');
    $('#topUndoBtn').click();
    equal(shown(),['btc-old'],'Undo after pointer creation lost a legacy drawing');
    openNamed('Eski düzen');
    equal(shown(),['old-preset'],'Legacy single-symbol layout did not load');
    goHome();
    equal(shown(),['btc-old'],'Legacy layout overwrote main drawings');
    openRecords();
    $('#chartPresetAutoLoad').click();
    equal(ids('BTCUSDT'),['old-autosave'],'Legacy autosave did not load');
    equal(ids('ETHUSDT'),['eth-old'],'Legacy autosave removed another symbol');
    $('#topUndoBtn').click();
    equal(shown(),['btc-old'],'Undo did not restore pre-autosave drawing');
    $('#topRedoBtn').click();
    equal(shown(),['old-autosave'],'Redo did not restore the automatic snapshot');

    saveNamed('Yeni düzen');
    equal(state.drawWorkspace,named('Yeni düzen'),'New record did not become the active workspace');
    equal(Object.keys(record('Yeni düzen').snapshot.drawingsBySymbol).sort(),['BTCUSDT','ETHUSDT'],'Layout saved a single symbol');
    applyDrawings([...drawingsOf(),drawing('named-private',54400)]);
    setSplitLayout('2v');
    state.splitPanes[1]={symbol:'BTCUSDT',tf:'4s'};
    renderSplitLayout();
    openDrawSettings('named-private','vis');
    const scope=$('[data-draw-scope]');
    scope.value='pane';
    scope.dispatchEvent(new Event('change',{bubbles:true}));
    $('#drawSetOk').click();
    equal(shown(),['old-autosave','named-private'],'Active pane lost its drawing');
    const preview=splitCells[1].canvas, context=preview.getContext('2d'), inks=[];
    const proto=CanvasRenderingContext2D.prototype, stroke=proto.stroke;
    patchDrawing('named-private',row=>({...row,style:{...row.style,color:'#ad13d1'}}));
    try {
      proto.stroke=function(...args) {
        if (this===context) inks.push(this.strokeStyle);
        return stroke.apply(this,args);
      };
      paintSplitPreview(preview,bars,getComputedStyle(document.documentElement),splitSlot(1),1);
    } finally { proto.stroke=stroke; }
    check(inks.includes('#df9000') && !inks.includes('#ad13d1'),'The preview did not respect drawing scope');
    activateSplitPane(1);
    equal(shown(),['old-autosave'],'Pane-specific drawing leaked to the other pane');
    applyDrawings([]);
    equal(ids(),['named-private'],'Clearing a pane removed another pane’s private drawing');
    $('#topUndoBtn').click();
    check(ids().includes('old-autosave'),'Undo did not restore the shared drawing');
    activateSplitPane(0);
    check(shown().includes('named-private'),'Other pane changed the private drawing');

    pickSym(resolveSym('ETHUSDT'));
    equal(shown(),['eth-old'],'Other symbol opened BTC drawings');
    applyDrawings([...drawingsOf(),drawing('temporary-eth',54500)]);
    pickSym(resolveSym('BTCUSDT'));
    equal(shown().sort(),['named-private','old-autosave'],'Symbol edits went into the wrong bucket');
    pickSym(resolveSym('ETHUSDT'));
    $('#topUndoBtn').click();
    equal(shown(),['eth-old'],'Switching symbols erased undo history');
    pickSym(resolveSym('BTCUSDT'));
    // Reset presentation order before checking the backup exactly.
    setSymbolDrawings([drawingsOf().find(row=>row.id==='old-autosave'),drawingsOf().find(row=>row.id==='named-private')]);

    goHome();
    equal(shown(),['old-autosave'],'Named layout changed the main workspace');
    equal(getDrawingPriceAt('BTCUSDT','named-private',Date.now(),named('Yeni düzen')),54400,'Inactive workspace alarm source was lost');
    equal(getDrawingPriceAt('BTCUSDT','named-private',Date.now()),null,'Drawing alarm resolved another workspace');
    openNamed('Yeni düzen');
    equal(shown(),['old-autosave','named-private'],'Reopening lost confirmed workspace edits');
    openRecords();
    const original=[...presetList.querySelectorAll('[data-preset-action="restore"]')]
      .find(item=>item.dataset.presetKey===named('Yeni düzen'));
    check(original,'No way to restore the named snapshot');
    original.click();
    equal(shown(),['old-autosave'],'Restoring the named snapshot kept newer drawings');
    $('#topUndoBtn').click();
    equal(shown(),['old-autosave','named-private'],'Named restore was not undoable');

    const download=URL.createObjectURL;
    const anchorClick=HTMLAnchorElement.prototype.click;
    let backup;
    try {
      URL.createObjectURL=blob=>{ backup=blob; return 'blob:workspace-fixture'; };
      HTMLAnchorElement.prototype.click=function(){};
      $('#exportJsonBtn').click();
    } finally {
      URL.createObjectURL=download;
      HTMLAnchorElement.prototype.click=anchorClick;
    }
    check(backup,'Backup export produced no file');
    const exported=JSON.parse(await backup.text());
    equal(exported.drawWorkspaces[named('Yeni düzen')].BTCUSDT.map(row=>row.id),['old-autosave','named-private'],'Backup missing named workspace');
    applyDrawings([]);
    await importBackup(exported,()=>ids().includes('named-private'));
    equal(shown(),['old-autosave','named-private'],'Backup import did not restore workspace drawings');

    openDrawSettings('named-private','coords');
    const point=$('[data-ptp="0"]');
    point.value=54800;
    point.dispatchEvent(new Event('input',{bubbles:true}));
    equal(getDrawingPriceAt('BTCUSDT','named-private',Date.now(),state.drawWorkspace),54400,
      'A drawing alarm used unconfirmed coordinates');
    saveState();
    check(saveAutomaticLayout(true),'Autosave was not written');
    const saved=readChartAutosave().snapshot;
    check(saved.drawingsBySymbol.BTCUSDT.find(row=>row.id==='named-private').pts[0].p===54400,'Autosave persisted a settings draft');
    $('#drawSetCancel').click();
    equal(saved.drawingsBySymbol.ETHUSDT.map(row=>row.id),['eth-old'],'Autosave omitted another symbol');
    setSymbolDrawings([],'ETHUSDT');
    openRecords();
    $('#chartPresetAutoLoad').click();
    equal(ids('ETHUSDT'),['eth-old'],'Autosave did not recover an offscreen symbol');
    sessionStorage.setItem(key,'reloaded');
    location.reload();
  } catch(error) {
    document.documentElement.dataset.perfResult='FAIL '+error.stack;
  }
})();
