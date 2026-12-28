# Bağımsız sunucu botları — Spot referanslı sanal işlem
28 Aralık 2026 — Murat'ın onayladığı mimari yönü: sonraki bot motorları cihazlardan bağımsız Cloudflare'de, Binance Spot piyasa verisiyle çalışacak. Gerçek Binance hesabı/ücretli plan ertelendi. Mevcut vadeli verili sanal motor ve geçmiş veriler korunur, otomatik dönüşüm yapılmaz.

## Pilot
REV-CZF, mevcut ortak kural motoru 202612280050 ile tek USDT spot paritesi / günlük / 1×. Kraken XBTUSDT (arayüz BTCUSDT) spot günlük mumlar ve son işlem fiyatı/borsa zamanı; 28 Aralık Cloudflare veri testi Kraken HTTP 200, Binance 403/451; Murat ayrı Kraken pilotunu onayladı. gerçekleşme sanal, komisyon/kayma modelindeki oranlar mevcut REV ile aynı, vadeli fonlama yok. LONG/SHORT yalnız sanal; gerçek spot short/teminat emri yok. Geç kalmış sinyalde geri tarihli işlem açılmaz. Resmî Binance Spot api-gcp veri adresi; 418/429'da bekle; 403/451'de dur, erişim engelinde başka adrese geçme; kayıtlar korunur. Son kullanıcı başlatma eylemi olmadan yeni oturum çalışmaz.
- Cloudflare Worker ve hesap başına ayrı Kraken anahtarlı SQLite Durable Object, dakika alarmı. Eski Binance pilot anahtarları ve yerel kayıtlar asla üstüne yazılmaz. Hesap hizmeti her istekte token doğrular; eski tarihçe ayrı kalır.
- Gerçek cihaz kapanışından bağımsız alarm testi; başlangıçta 500+ kapanmış mum ile flat, eski işlemleri açmaz. Durdur mevcut pozisyon ve defteri korur, yeni açılış yok; yeniden başlatma aynı oturumu devam ettirir. Pilot tek oturum, kayıt silme/yenileme yok.
- Profil → REV-CZF · Kraken Bulut Pilot. Ayar Kaydet → Başlat; aksi durumda pasif. Diğer cihaz aynı hesabın sunucudaki durumunu okur ve durdurabilir. Eski botun Başlat düğmesi değişmedi. Çalışan yerel stratejileri otomatik durdurmaz/birleştirmez.
- Sınır: veri 2.000 mum/500 kapalı işlem, ardından güvenli duraklama; ilk pilot günlük tek parite. Tüm bot motorlarının taşınması ve ortak Radar kartına entegrasyon aşamalı kalemler; bu pilot bütün botların taşındığı anlamına gelmez.

## Sonraki aşamalar
1. Gerçek Cloudflare sürekliliği, iki hesap ve iki cihaz ayrımı, fiyat/olay ve kapanış karşılaştırması.
2. Aynı motorun çoklu parite/zaman dilimi ve kullanıcının kaydettiği kapsamı uygulaması, ortak istek bütçesi, tek yürütücü kilidi, yeni sunucu tarihçesi Radar'a. Her stratejinin kendi sinyal/stop/TP/kapasite testi. Açık eski vadeli işlemler yeni spot kaynağa çevrilmez.
3. Veri-tick gecikmesi ve yük ölçümü; ücretsiz kota dolmadan sınırlama ve durum uyarıları. Gerçek işlem altyapısı ayrı, kullanıcı onayı olmadan bağlanmaz.
