/* SPDX-License-Identifier: GPL-3.0-only */
'use strict';

const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
const TALIB = 'https://cdn.jsdelivr.net/npm/talib-web@0.1.3/lib/';
const SOURCE = 'https://raw.githubusercontent.com/iterativv/NostalgiaForInfinity/14973b2d2ee11d2862b418990bb8c882b2377646/NostalgiaForInfinityX8.py';
let runtime;

async function readSource(url) {
  const response = await fetch(url, {signal:AbortSignal.timeout(25000)});
  if (!response.ok) throw new Error(`NFI kaynağı alınamadı (${response.status}).`);
  return response.text();
}

async function start() {
  importScripts(PYODIDE + 'pyodide.js');
  const [python, library, strategy, bridge] = await Promise.all([
    loadPyodide({indexURL:PYODIDE}),
    import(TALIB + 'index.esm.js'),
    readSource(SOURCE),
    readSource(new URL('bridge.py',self.location.href))
  ]);
  const [wasm] = await Promise.all([library.init(TALIB + 'talib.wasm'),python.loadPackage(['numpy','pandas'])]);
  self.calculateTa = (name, columns, options, outputCount) => {
    const length = columns[0].length;
    if (length < 1) return [0,...Array.from({length:outputCount},()=>[])];
    const allocated = [];
    function allocate(bytes) {
      const pointer = wasm._malloc(bytes);
      if (!pointer) throw new Error('TA-Lib belleği dolu.');
      allocated.push(pointer);
      return pointer;
    }
    try {
      const inputs = columns.map(column => {
        const pointer = allocate(length * 8);
        wasm.HEAPF64.set(column,pointer / 8);
        return pointer;
      });
      const begin = allocate(4), count = allocate(4);
      const outputs = Array.from({length:outputCount},()=>allocate(length * 8));
      const args = [0,length - 1,...inputs,...options,begin,count,...outputs];
      const error = wasm.ccall('TA_' + name,'number',args.map(()=> 'number'),args);
      if (error !== 0) throw new Error(`TA-Lib ${name}: ${error}`);
      const offset = wasm.HEAP32[begin / 4], size = wasm.HEAP32[count / 4];
      return [offset,...outputs.map(pointer=>Array.from(wasm.HEAPF64.subarray(pointer / 8,pointer / 8 + size)))];
    } finally {
      for (const pointer of allocated.reverse()) wasm._free(pointer);
    }
  };
  python.FS.writeFile('/home/pyodide/NostalgiaForInfinityX8.py',strategy);
  python.runPython(bridge);
  return python.globals.get('run_signals');
}

let queue = Promise.resolve();
self.onmessage = ({data}) => {
  const {id,payload} = data;
  queue = queue.then(async () => {
    try {
      runtime ??= start().catch(error => { runtime=null; throw error; });
      const run = await runtime;
      const result = JSON.parse(run(JSON.stringify(payload)));
      self.postMessage({id,...result});
    } catch (error) {
      console.error('NostalgiaForInfinity X8',error);
      self.postMessage({id,error:'X8 hesaplaması başarısız. Göstergeyi yeniden açarak tekrar dene.'});
    }
  });
};

