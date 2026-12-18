'use strict';
const el = id => document.getElementById(id);
const sampleCount = 144;
const chartLib = window.LightweightCharts;
const axisLabel = index => String(index);
const green = '#07805d', red = '#dc6858';
const chart = chartLib.createChart(el('chart'), {
  autoSize: true,
  layout: { textColor: '#54675f', fontFamily: 'system-ui, sans-serif', attributionLogo:true },
  localization: {locale: 'tr-TR', timeFormatter: axisLabel},
  grid: { vertLines: {color:'#f1f5f2'}, horzLines: {color:'#e6ede8'} },
  crosshair: { mode: chartLib.CrosshairMode.Normal, vertLine:{color:'#6e9082'},horzLine:{color:'#6e9082'} },
  rightPriceScale: {borderVisible:false, scaleMargins:{top:0.09,bottom:0.14}},
  timeScale: {borderVisible:false, tickMarkFormatter:axisLabel, timeVisible:true, secondsVisible:true, minBarSpacing:1},
  handleScroll:{vertTouchDrag:false}
});
const common = {priceLineVisible:false, lastValueVisible:false};
const line = chart.addSeries(chartLib.AreaSeries, {
  ...common, lineColor:green, lineWidth:3, topColor:'#5bd5a966', bottomColor:'#f6fdf900'
});
const bars = chart.addSeries(chartLib.CandlestickSeries, {
  ...common, visible:false, upColor:green,downColor:red,wickUpColor:green,wickDownColor:red,borderVisible:false
});
let candles = false;
let samples = [];
const decimal = new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2, maximumFractionDigits:2});
function legend(index) {
  const item = samples[index] || samples.at(-1);
  const fields = candles ? [['İlk',item.open],['En yüksek',item.high],['En düşük',item.low],['Son',item.close]] : [['Değer',item.close]];
  el('legend').innerHTML = 'Örnek '+item.time+' · '+fields.map(([label,n]) => label+' <strong>'+decimal.format(n)+'</strong>').join(' · ');
}
function pine(period, amplitude) {
  const draw = candles ? `a = wave(bar_index)
b = wave(bar_index + 0.25)
c = wave(bar_index + 0.5)
d = wave(bar_index + 0.75)
e = wave(bar_index + 1)
hi = math.max(a, b, c, d, e)
lo = math.min(a, b, c, d, e)
ink = e >= a ? #07805D : #DC6858
plotcandle(a, hi, lo, e, color=ink, wickcolor=ink, bordercolor=ink)`
    : 'plot(wave(bar_index + 1), color=#07805D, linewidth=3)';
  return `//@version=6
indicator("Dalga", overlay=false)
period = input.int(${period}, "Periyot", minval=16, maxval=96, step=4)
amp = input.int(${amplitude}, "Genlik", minval=1, maxval=10)

wave(float x) =>
    t = 2 * math.pi * x / period
    amp * (math.sin(t) + 0.25 * math.sin(3 * t + 0.8))

${draw}
`;
}
function refresh() {
  const period = Number(el('period').value), amplitude = Number(el('amplitude').value);
  el('length').value = period;
  el('height').value = amplitude;
  const wave = x => {
    const t = 2*Math.PI*x/period;
    return amplitude * (Math.sin(t) + 0.25*Math.sin(3*t+0.8));
  };
  // Numeric time keys act as sequential sample numbers on the horizontal axis.
  samples = Array.from({length:sampleCount}, (_,time) => {
    const points = [0,0.25,0.5,0.75,1].map(offset => wave(time+offset));
    return {time,open:points[0],close:points[4],high:Math.max(...points),low:Math.min(...points)};
  });
  line.setData(samples.map(({time,close}) => ({time,value:close})));
  bars.setData(samples);
  legend();
  el('chart').setAttribute('aria-label', `Periyot ${period}, genlik ${amplitude}, 144 örnekli ${candles?'mum':'çizgi'} grafiği`);
  el('code').textContent = pine(period,amplitude);
  el('download').href='data:text/plain;charset=utf-8,'+encodeURIComponent(el('code').textContent);
  el('how').textContent = candles ? 'plotcandle() her aralığın ilk, en yüksek, en düşük ve son değerlerini çizer.' : 'wave() bir noktayı hesaplar. plot() bu noktaları bir çizgiyle birleştirir.';
  el('note').textContent = '144 örnekte '+(sampleCount/period).toLocaleString('tr-TR',{maximumFractionDigits:2})+' döngü var. '+(candles?'Yeşil gövde artışı, mercan rengi azalışı gösterir.':'Grafiği yakınlaştırabilir, bir noktanın değerini imleçle veya basılı tutarak okuyabilirsin.');
  el('result').textContent='';
}
function graph(useBars) {
  candles = useBars;
  el('line').setAttribute('aria-pressed', !candles);
  el('bars').setAttribute('aria-pressed', candles);
  line.applyOptions({visible:!candles});
  bars.applyOptions({visible:candles});
  refresh();
  el('code').parentElement.scrollTop=0;
}
function step(editing) {
  el('first').setAttribute('aria-pressed',!editing);
  el('second').setAttribute('aria-pressed',editing);
  el('controls').hidden = editing;
  el('editor').hidden = !editing;
  el('result').textContent='';
}
chart.subscribeCrosshairMove(({time})=>legend(time));
function showAll() {
  chart.timeScale().setVisibleLogicalRange({from: -3, to:sampleCount+1});
}
el('fit').onclick = showAll;
el('line').onclick = () => graph(false);
el('bars').onclick = () => graph(true);
el('period').oninput = el('amplitude').oninput = refresh;
el('reset').onclick = () => {
  el('period').value='48';
  el('amplitude').value='6';
  graph(false);
  showAll();
};
el('first').onclick=()=>step(false);
el('second').onclick=()=>step(true);
el('next').onclick=()=>{step(true); el('back').focus({preventScroll:true});};
el('back').onclick=()=>{step(false); el('period').focus({preventScroll:true});};
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(el('code').textContent);
    el('result').textContent='Kod kopyalandı.';
  } catch {
    const range=document.createRange();
    range.selectNodeContents(el('code'));
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    el('result').textContent='Kod seçildi. Kopyala komutunu kullanabilirsin.';
  }
};
refresh();
showAll();
