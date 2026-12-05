function pineRenderingFixture(paint,paneRange) {
  const canvas=document.createElement('canvas');
  canvas.width=420;
  canvas.height=220;
  const ink=canvas.getContext('2d',{willReadFrequently:true});
  const calls={fillRect:0,strokeRect:0,fillText:0,stroke:0};
  for (const name of Object.keys(calls)) {
    const draw=ink[name];
    ink[name]=function(){calls[name]++;return draw.apply(this,arguments);};
  }
  let indexReads=0;
  const candles=Array.from({length:30000},(_,i)=>{
    const base=100+Math.sin(i)*8;
    return {get i(){indexReads++;return i;},o:base,c:base+2,h:base+5,l:base-3,col:'#26a69a'};
  });
  candles.splice(20001,0,{i:20000,o:100,c:102,h:109,l:98,col:'#3774ff',bord:'#fff'});
  const common={left:19997,right:20014,bgcolor:'#293454',border_color:'#e5b656',border_width:2,text:'RBB',extend:'right'};
  const invisible=Array.from({length:420},(_,i)=>({...common,top:i%2?150:68,bottom:i%2?140:60}));
  const boxes=[...invisible,{...common,top:116,bottom:106},
    {...common,left:20020,top:125,bottom:120.3,border_width:5},
    {...common,left:20034,top:80.1,bottom:76,border_width:5},
    {...common,left:20040,top:110,bottom:104,extend:'none',right:20049}];
  const plots=[
    {style:'line',v:new Array(30000).fill(140),c:[],lw:2},
    {style:'stepline',v:new Array(30000).fill(65),c:[],lw:3},
    {style:'line',v:new Array(30000).fill(98),c:[],lw:1},
    {style:'area',v:new Array(30000).fill(135),c:[],lw:1,hb:118}
  ];
  const top=14,bottom=198,i0=20000,i1=20049;
  const out={candles,boxes,plots,bg:[],fills:[],hl:[],lines:[],labels:[],shapes:[],sigs:[]};
  const range=paneRange(out,i0,i1);
  ink.save(); ink.beginPath(); ink.rect(0,top,canvas.width,bottom-top); ink.clip();
  const t0=performance.now();
  paint(ink,out,{bars:[],xOf:i=>8+(i-i0)*8,y:v=>top+(120-v)*(bottom-top)/40,i0,i1,bw:8,pw:420,top,bottom,mode:'main'});
  const elapsed=performance.now()-t0;
  ink.restore();
  const pixels=ink.getImageData(0,0,canvas.width,canvas.height).data;
  return {calls,indexReads,pixels,elapsed,range};
}
