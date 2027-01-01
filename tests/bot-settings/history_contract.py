"""Exact two-row history table contract, independent of CSS-grid innerText newlines.

WebKit versions differ on the synthesized whitespace between nested grid/flex
children. The visible value in each leaf and its measured row/column position,
not the concatenated innerText of a whole cell, define the UI.
"""

def assert_history_cells(summary, expected, context=''):
    actual=summary.evaluate("""s=>{
        const cellClasses=['pc-history-bot-cell','pc-history-symbol','pc-history-frame',
          'pc-history-direction','pc-history-entry','pc-history-tp','pc-history-exit','pc-history-cash','pc-unified-net-pnl'];
        const cells=[...s.children];
        const rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height};};
        const leaf=e=>{
          const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect(),c=e.getBoundingClientRect();
          const text=e.textContent,st=getComputedStyle(e);
          return {text,visible:!!e.getClientRects().length&&st.visibility==='visible'&&st.display!=='none'&&c.width>0&&c.height>0,
            oneLine:r.getClientRects().length===1,contained:b.left>=c.left-1&&b.right<=c.right+1&&b.top>=c.top-1&&b.bottom<=c.bottom+1};
        };
        const merged=i=>[1,2,3,7].includes(i);
        return {
          columns:cells.map((c,i)=>c.classList.contains(cellClasses[i])),
          merged:cells.map((c,i)=>[c.classList.contains('pc-history-merged'),c.childElementCount]),
          text:cells.slice(0,8).map((c,i)=>merged(i)?leaf(c):[...c.children].map(leaf)),
          rects:cells.map(c=>({cell:rect(c),lines:[...c.children].map(rect)}))
        };
    }""")
    assert actual['columns']==[True]*9,(context,'wrong history columns/order',actual)
    assert actual['merged']==[[False,2],[True,0],[True,0],[True,0],[False,2],[False,2],[False,2],[True,0],[False,2]],(context,'wrong split/merged cells',actual)
    text=[x['text'] if isinstance(x,dict) else [y['text'] for y in x] for x in actual['text']]
    assert text==expected,(context,'unexpected visible cell values',text,expected)
    for x in actual['text']:
        for leaf in ([x] if isinstance(x,dict) else x):
            assert leaf['visible'] and leaf['oneLine'] and leaf['contained'],(context,'missing or clipped history value',leaf,actual)
    rects=actual['rects']
    top,bottom=rects[0]['lines']
    near=lambda a,b: abs(a-b)<=1
    for i,col in enumerate(rects):
        cell=col['cell']
        assert near(cell['y'],rects[0]['cell']['y']) and near(cell['h'],rects[0]['cell']['h']), (context,'unequal column height',i,col,rects)
        if i in (1,2,3,7):
            assert near(cell['y'],top['y']) and near(cell['y']+cell['h'],bottom['y']+bottom['h']), (context,'merged cell does not span both lines',i,col,rects)
        else:
            a,b=col['lines']
            assert near(a['y'],top['y']) and near(a['h'],top['h']) and near(b['y'],bottom['y']) and near(b['h'],bottom['h']) and near(a['y']+a['h'],b['y']), (context,'split row alignment',i,col,rects)
