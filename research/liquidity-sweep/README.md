# Likidite süpürmesi stratejisi

Strateji, BTCUSDT, ETHUSDT ve SOLUSDT sürekli vadeli kontratlarında 15 ve 30 dakikayı ayrı değerlendirir. 4 saatlik yön son kapanan mumun EMA20 ve EMA50 konumu, EMA20 eğimi ve kapanış yönüyle belirlenir. Giriş için önceden teyit edilmiş pivotun süpürülmesi, aynı mumda geri alınması ve yön tarafında en az %51 Binance taker hacmi gerekir.

Stop süpürme fitilinin bir fiyat adımı dışındadır. İlk hedef komisyon ve beklenen kayma dahil stop riskinin en az 1,5 katını net bırakacak şekilde hesaplanır. Pozisyon açıkken ödenen fonlama hedefi gerektiğinde daha uzağa taşır. Giriş sonraki mumun açılışında, dolum kontrolleri 5 dakikalık mumlarla modellenir. 

## Yeniden çalıştırma

Node.js 22 veya üzeri yeterlidir. Herkese açık Binance verisi kullanılır.

```sh
node download.cjs
node check.cjs
node check-data.cjs
node backtest.cjs
```

Komutları bu dizinden çalıştırın. Veri `data/` altında, özet JSON ve işlem CSV dosyaları depo kökündeki `outputs/` altında oluşur. Ana test, önceki VWAP çalışmasından ayrı 120 günü kapsar. Yakın 120 günlük tekrar kontrolü ve önceki çalışmanın bitişinden sonraki kısa pencere ayrı raporlanır.
