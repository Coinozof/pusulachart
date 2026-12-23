# KLineChart göstergeleri

13 ayrı gösterge hesaplaması, KLineChart (Apache-2.0) kaynaklarındaki OHLCV formüllerine dayanarak PusulaChart'ın kendi Pine motoru için yeniden yazılmıştır. Upstream: https://github.com/klinecharts/KLineChart/tree/4a67cb9c0ac5395b0f0c65197ba5c1230b09cda0/src/extension/indicator. Apache 2.0 lisansı `vendor/klinechart-LICENSE.txt` dosyasındadır.

AO, BIAS, BRAR, BBI, CR, DMA, EMV, PSY, ROC, TRIX, VR, PVT, KDJ. Mevcut MA/EMA/RSI/MACD vb. tekrarlanmadı. KLineChart AVP, gerçek turnover gerektirir ve Pine OHLCV veri yüzeyinde yoktur; tahmin üretilmedi. EMV yalnız gerçek mum hacmi varsa çizilir. KLineChart'ın görsel motoru entegre edilmemiştir. Parametreler kullanıcı tarafından ayrı ayrı düzenlenebilir.
