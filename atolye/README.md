# Grafik atölyesi

`atolye/index.html` tek başına açılır. Sayfa örnek sayı dizisini JavaScript ile yerel olarak hesaplar. Grafik türü, periyot ve genlik geçicidir. Hesap, dış veri kaynağı veya kalıcı depolama kullanılmaz.

1. **Lightweight Charts** bölümünde periyodu ve genliği değiştirin. Çizgi ve mum görünümlerini karşılaştırın.
2. **Pine Script** bölümünde güncellenen v6 örneğini inceleyin. Kopyalayın veya `.pine` dosyası olarak indirin. Önizlemede Pine derleyicisi çalışmaz.

## Doğrulama

Python Playwright ve Chromium bulunan ortamda depo kökünden `python -B tests/atolye/browser.py` çalıştırın. Test kendi geçici HTTP sunucusunu açar.

## Kaynak

[TradingView Lightweight Charts™ 5.4.0](https://github.com/tradingview/lightweight-charts/tree/v5.4.0) paketinin npm üzerindeki bağımsız üretim dosyası değiştirilmeden `vendor/` altına eklendi. [Lisans](vendor/LICENSE.txt) ve [telif bildirimi](vendor/NOTICE.txt) aynı klasördedir.
