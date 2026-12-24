"""Synthetic bot journal rows: all cells use the selected theme, including sticky column."""
import os,re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
URL=os.getenv('PUSULA_TEST_URL','http://127.0.0.1:8789/')
raw=(Path(__file__).resolve().parents[2]/'index.html').read_text()
marker='accountWorkspace.canApplyAutomatically(()=>'
assert raw.count(marker)==1
html=raw.replace(marker,"""
window.journalThemeFixture={
  init:()=>{const now=Date.now();state.journal=[
    {id:'theme-alfa',source:'ai_sim',botTag:'ALFA BOT',sym:'BTCUSDT.P',side:'LONG',tf:'30d',status:'open',entryAt:now-60000,entry:100,mark:105,value:100,qty:1,quote:'USDT',buyCount:1},
    {id:'theme-avwap',source:'ai_sim',botTag:'AVWAP-3X',sym:'ETHUSDT.P',side:'SHORT',tf:'4s',status:'closed',entryAt:now-3600000,t:now-10000,entry:100,exit:102,pnl:-2,value:100,qty:1,quote:'USDT',buyCount:1}
  ];journalView='backtest';setDockPanel('journal',true);renderJournal();},
  theme:id=>{applyTheme(id,false);renderJournal()},
  dashboard:()=>{journalView='dashboard';journalLayout='calendar';renderJournal()},
  ids:()=>Object.keys(THEME_MAP),
  rows:()=>state.journal.map(r=>[r.id,r.status,r.pnl])
};
"""+marker)
def run(browser,width):
 page=browser.new_page(viewport={'width':width,'height':850},is_mobile=width<768,has_touch=width<768,locale='tr-TR',service_workers='block')
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort())
 page.route(re.compile('^'+re.escape(URL)+r'(?:\?.*)?$'),lambda r:r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html))
 page.route_web_socket('**/*',lambda ws:None)
 page.goto(URL);page.wait_for_function('!!window.journalThemeFixture');page.evaluate('journalThemeFixture.init()')
 row=page.locator('#dock .journal-table tbody tr').first;expect(row).to_be_visible()
 expect(page.locator('#pcJournalAnalytics')).to_have_count(0)
 snapshot=page.evaluate('journalThemeFixture.rows()')
 ids=page.evaluate('journalThemeFixture.ids()')
 if width<768: ids=[x for x in ids if x in ['light-sand','light-plaster','dark-basalt'] or 'neutral' in x or 'glass' in x][:10]
 assert 'light-sand' in ids
 for tid in ids:
  page.evaluate('id=>journalThemeFixture.theme(id)',tid)
  v=page.evaluate("""() => {
    const table=document.querySelector('#dock .journal-table'),cells=[...table.querySelectorAll('tbody tr:first-child td')];
    const color=(e,k)=>getComputedStyle(e)[k];
    const probe=document.createElement('span');probe.style.backgroundColor='var(--pc-ui-panel)';document.body.append(probe);
    const panel=color(probe,'backgroundColor');probe.remove();
    const fg=cells.map(e=>color(e,'color'));const bg=cells.map(e=>color(e,'backgroundColor'));
    const sym=table.querySelector('.j-sym-link'),tf=table.querySelector('.j-tf-badge');
    return {panel,bg,fg,sym:color(sym,'color'),tf:color(tf,'color')};
  }""")
  assert len(v['bg'])>=4 and all(x==v['panel'] for x in v['bg']),(tid,width,v['bg'][:4],v['panel'])
  assert v['sym']!=v['panel'] and v['tf']!=v['panel'],(tid,width,v)
  assert page.evaluate('journalThemeFixture.rows()')==snapshot
 page.evaluate('journalThemeFixture.dashboard()');expect(page.locator('#pcJournalAnalytics')).to_have_count(0);expect(page.locator('.journal-calendar')).to_be_visible()
 assert page.evaluate('journalThemeFixture.rows()')==snapshot
 print('PASS journal palette, no report charts and unchanged records',width,len(ids),flush=True)
 page.close()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (1366,390):run(b,width)
 b.close()
