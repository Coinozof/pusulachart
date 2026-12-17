import { randomBytes } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';

const origin = 'https://coinozof.github.io';
const api = 'https://pusula-hesap.coinozof.workers.dev/v1/account';

// Only preflight is retried while workers.dev publishes the new endpoint.
export async function verifyAccounts(request = fetch) {
  const options = { redirect: 'error', signal: AbortSignal.timeout(90000) };
  for (let attempt = 1; ; attempt++) {
    try {
      const cors = await request(api, { ...options, method: 'OPTIONS', headers: {
        Origin: origin, 'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'authorization,content-type'
      }});
      assert.equal(cors.status, 204);
      assert.equal(cors.headers.get('Access-Control-Allow-Origin'), origin);
      assert.match(cors.headers.get('Access-Control-Allow-Headers'), /authorization/i);
      break;
    } catch (error) {
      if (attempt >= 10 || options.signal.aborted) throw error;
      await delay(4000);
    }
  }
  const handle = 'check_' + randomBytes(10).toString('hex');
  const password = randomBytes(24).toString('hex');
  async function call(action, token, data = {}, status = 200) {
    const response = await request(api + (action.startsWith('workspace') ? '/workspace' : ''), {
      ...options, signal: AbortSignal.timeout(15000), method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify({ handle, action, ...data })
    });
    assert.equal(response.status, status, action + ' HTTP ' + response.status);
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
    assert.match(response.headers.get('Cache-Control'), /no-store/);
    return response.json();
  }

  const first = await call('register', null, { password, name: 'Test', color: '#0088aa', device: 'Desktop' });
  let cleanup = first.token;
  try {
    const second = await call('login', null, { password, device: 'Phone' });
    assert.equal(second.account.id, first.account.id);
    assert.equal(second.devices.length, 2);
    cleanup = second.token;
    const workspace = {pusula_terminal_v5:'{"symKey":"ETHUSDT","favLists":[]}'};
    assert.equal((await call('workspaceGet',second.token)).revision,0);
    const bot={id:'test_bot',name:'Test botu',type:'AVWAP-3X',status:'paused',lastCheckAt:null,matches:0,symbols:[]};
    const asOf=Date.now(), health={asOf,total:2,fresh:1,missing:1,lastAt:asOf-100};
    await call('workspaceBotReport',first.token,{bots:[bot],health});
    const telemetry=await call('workspaceBotStatus',second.token);
    assert.deepEqual(telemetry.bots,[bot]);
    assert.deepEqual(telemetry.health,health);
    assert.equal((await call('workspaceSave',first.token,{revision:0,data:workspace})).revision,1);
    assert.deepEqual((await call('workspaceGet',second.token)).data,workspace);
    await call('workspaceSave',second.token,{revision:0,data:workspace},409);
    await call('revoke', second.token, { id: first.devices[0].id });
    await call('session', first.token, {}, 401);
    await call('workspaceGet',first.token,{},401);
    assert.equal((await call('session', second.token)).devices.length, 1);
  } finally {
    await call('delete', cleanup, { password });
    await call('session', cleanup, {}, 401);
  }
  console.log('Kayıt, iki cihazda çalışma alanı, oturum iptali ve test hesabı temizliği başarılı.');
}

if (import.meta.main) await verifyAccounts();
