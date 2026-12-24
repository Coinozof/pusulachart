# Nexus SMC Bot (araştırma sürümü)

Kaynak: https://github.com/Opselon/NexusTradingForexBot/tree/3a6a18160f87090e1bff85b266cc05978b1d906b (MIT; lisans notu licenses/NexusTradingForexBot-LICENSE.txt).
Nexus'un özgün ScalpNet ağı MT5 XAUUSD M1 tick ve 50 boyutlu özellik sözleşmesi ile çalışır. Binance OHLCV verisi bu sözleşmenin eşdeğeri değildir. Bu nedenle bağımsız, **AI olmayan** Binance USD-M kapalı mumlu araştırma adayı kurulmuştur. ScalpNet ve gerçek order flow/OFI, tick hızı, gerçek geçmiş spreadi, MT5 broker adaptörü veya AI güven olasılığı simüle edilmez; doğrulanmış model gelmeden AI çağrısı engellenir.

- Sweep dönüş + trend: fiyat havuzunun fitille aşılması ve geri kapanması, önceki ATR'nin %15'i süpürme ve gövde, EMA20/50 yön uyumu.
- Daha seçici SMC: sweep sonrasında BOS/CHoCH, aynı yönlü OB ve FVG, FVG ortasına limit. Stop sweep ekstremi + 0,1 ATR, varsayılan hedef 2,5R; 12 mum zaman çıkışı.
- Kapalı mum kararları; sonraki mumda işlem; stop önce; tek ortak açık pozisyon, %1 varsayılan risk, 1x notional tavanı, komisyon ve kayma taraf başına, fonlama. Geçmiş spread ayrı veri olmadığı için kayma varsayımı gerçek spread ölçümü değildir.
- Radar kartı adı ve Ayarlar; Backtest, cihazda sanal Test Et, Durdur, grafik işaretleri, yerel alarm, CSV; hiçbir gerçek emir yolu yok.
- Gerçek 4 parite ön testi (BTC ETH SOL BNB, Aug–Sep ve Oct–Nov 2026; 1000 USD ortak kasa, 1% risk, 0.05% fee ve 0.02% slippage / taraf): bütün 5 ve 15 dk varyantları negatif. 15 dk SMC -23.37 / -28.03 USDT; 5 dk SMC -140.05 / -95.27 USDT; 5 dk sweep -493.04 / -411.10 USDT; 15 dk sweep -214.19 / -235.66 USDT. Kârlılık kanıtı yok. Optimizasyon yapılmadı, gerçek ScalpNet modeli test edilmedi.
