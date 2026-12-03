import { LiquidationMaps } from './liquidation-map.mjs';

const path = '/api/market/liquidation-map';
const origin = 'https://coinozof.github.io';

export async function marketLiquidationResponse(request, env) {
  if (new URL(request.url).pathname !== path) return null;
  const client = request.headers.get('Origin');
  if (client && client !== origin) return Response.json({error:'Geçersiz kaynak.'},{status:403});

  const store = env.MARKET_LIQUIDATIONS;
  const headers = { 'Access-Control-Allow-Origin':origin, 'Access-Control-Allow-Methods':'GET, OPTIONS',
    'Cache-Control':'no-store' };
  if (request.method === 'OPTIONS') return new Response(null,{status:204,headers});
  if (request.method !== 'GET') return Response.json({error:'Geçersiz yöntem.'},{status:405,headers});
  if (!store) return Response.json({error:'Tasfiye haritası deposu bağlı değil.'},{status:503,headers});

  const result = await store.get(store.idFromName('ironflow')).fetch(request);
  const responseHeaders = new Headers(result.headers);
  for (const [key,value] of Object.entries(headers)) responseHeaders.set(key,value);
  return new Response(result.body,{status:result.status,headers:responseHeaders});
}

export class MarketLiquidationStore {
  constructor(ctx, env) {
    this.maps = new LiquidationMaps(ctx.storage,env);
  }

  fetch(request) {
    return this.maps.get(new URL(request.url).searchParams.get('coin'));
  }
}
