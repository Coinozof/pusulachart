"""Actual Radar new-card opt-in, using only a synthetic exchange host/clock."""
import os
from playwright.sync_api import sync_playwright,expect
URL=os.environ.get('PUSULA_TEST_URL','http://127.0.0.1:8796/')
keys=['sniper','star','bakome','darula','apex','fractal']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    for w in (1366,390,320):
        pg=b.new_page(viewport={'width':w,'height':880},has_touch=w<768,is_mobile=w<768,locale='tr-TR',service_workers='block')
        pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(URL) else r.abort());pg.route_web_socket('**/*',lambda ws:None)
        pg.route('https://fapi.binance.com/fapi/v1/exchangeInfo',lambda r:r.fulfill(json={'symbols':[{'symbol':'BTCUSDT','baseAsset':'BTC','quoteAsset':'USDT','status':'TRADING','contractType':'PERPETUAL','pricePrecision':2}]},headers={'Access-Control-Allow-Origin':'*'}))
        pg.add_init_script('Date.now=()=>Date.UTC(2026,5,1,12,1,1)')
        errors=[];pageerrors=[]
        pg.on('pageerror',lambda error: pageerrors.append(str(error)))
        pg.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
        pg.on('requestfailed',lambda req: errors.append(req.url+' '+str(req.failure)))
        pg.goto(URL+'?botCardV3=preview')
        try:
            pg.wait_for_function("['sniper','star','bakome','darula','apex','fractal'].every(k=>document.querySelector('[data-unified-bot='+k+']'))")
        except Exception:
            print('Page errors:',pageerrors,flush=True);print('Browser diagnostics:',errors[-5:],flush=True)
            print('Mount diagnostics:',pg.evaluate('''()=>({ready:document.readyState, enabled:window.__pcUnifiedSettingsEnabled, policy:!!window.PusulaBotSettingsPolicy, view:!!window.PusulaBotSettingsView, adapters:!!window.PusulaBotSettingsAdapters, host:!!window.__pcIctHost, scope:!!window.PusulaBotScope, runtime:!!window.PusulaPaperRuntime, buttons:[...document.querySelectorAll('.radar-bot')].map(e=>[e.id,e.querySelector('[data-pc-unified-preview]')?.id]), mounted:[...document.querySelectorAll("[data-unified-bot]")].map(e=>e.dataset.unifiedBot), scripts:[...document.scripts].map(s=>s.src).filter(s=>s.includes("bot-settings")||s.includes("ict"))})'''),flush=True)
            raise
        pg.evaluate("""()=>{const old=window.__pcIctHost;window.__pcIctHost=()=>({...old(),curSym:{s:'BTCUSDT.P'},syms:[{s:'BTCUSDT.P',ex:'bnf'},{s:'ETHUSDT.P',ex:'bnf'}],favLists:[{id:'runtime-list',name:'Zaman test listesi',pairs:['BTCUSDT.P','ETHUSDT.P']}],request:async()=>{throw Error('No call before next close');}});}""")
        pg.locator('#pcMobRadarBtn' if w<768 else '#workspaceRail [data-dock=scan]').click()
        for k in keys:
            pg.locator('#'+k+'Settings').click()
            card=pg.locator('[data-unified-bot="'+k+'"]')
            expect(card).to_be_visible()
            pg.wait_for_function("k=>[...document.querySelector('[data-unified-bot='+k+'] [data-field=scope]').options].some(o=>o.value==='__pair_search')",arg=k)
            assert card.locator('[data-field=frame] option').evaluate_all("els=>els.map(x=>x.value)")==['all','15m','30m','1h','2h','4h','6h','12h','1d']
            card.locator('[data-field=scope]').select_option('__pair_search');card.locator('[data-bot-pair-search]').fill('BTCUSDT');card.locator('.pc-bot-pair-results [data-symbol-option]').filter(has_text='BTCUSDT.P').first.click();expect(card.locator('[data-field=scope]')).to_have_value('pair:BTCUSDT')
            card.locator('[data-field=frame]').select_option('12h')
            card.locator('[data-field=leverage]').select_option('2')
            card.locator('[data-field=allocation]').select_option('fixed')
            card.locator('[data-field=amount]').fill('50');card.locator('[data-field=amount]').press('Tab')
            card.locator('[data-field=stopPct]').select_option('2')
            expect(card.locator('[data-field=size]')).to_have_text('100 $')
            card.locator('[data-field=target]').select_option('r:2')
            assert card.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
            card.get_by_role('button',name='KAYDET',exact=True).click()
            card.get_by_role('button',name='BOTU BAŞLAT').click()
            expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_enabled()
            record=pg.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k))?.value?.settings",k)
            assert record and record['symbols']==['BTCUSDT'] and (record.get('mode') or record.get('hours') or record.get('frame'))=='card:12h',record
            assert record['config']['cardPolicy']['amount']==50 and record['config']['cardPolicy']['target']=='r:2',record
            card.get_by_role('button',name='BOTU DURDUR').click()
            expect(card.get_by_role('button',name='BOTU DURDUR')).to_be_disabled()
            expect(card.locator('[data-field=scope]')).to_be_enabled()
            expect(card.get_by_role('button',name='BOTU BAŞLAT')).to_be_disabled()
            card.get_by_role('button',name='BOTU BAŞLAT').click(force=True)
            expect(card.locator('.pc-unified-status')).to_contain_text('ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ')
            expect(card.locator('[data-field=amount]')).to_be_enabled()
            expect(card.locator('[data-field=cash]')).to_be_enabled()
            expect(card.locator('[data-field=available]')).to_be_enabled()
            assert pg.evaluate("k=>JSON.parse(sessionStorage.getItem('pc-paper-runtime-v1:'+k)).value.settings",k)==record
            assert card.locator('[data-field=scope]').is_enabled()
            pg.locator('#'+k+'Settings').click()
        print('Actual six Radar adapters:',w,'PASS',flush=True)
        pg.close()
    b.close()
