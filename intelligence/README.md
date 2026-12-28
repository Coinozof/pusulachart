# PusulaChart — AI Araştırma ve Dünya İstihbaratı
İki bağımsız tam ekran pencere, sağ araç çubuğu (telefon: sağ grafik kısayolları). Pencereler arasında geçiş ve grafiğe dönüş grafiği yeniden oluşturmaz, botları durdurmaz, hesap/işlem kayıtlarına yazmaz. Mevcut Piyasa Nabzı paneli korunur.

## Veri ve çalışma durumu
- WorldMonitor Finance tasarımından ilham alınmış özgün uygulama. WorldMonitor AGPL-3.0 kodu, marka öğeleri, ücretli API veya verileri kopyalanmamıştır.
- Natural Earth 1:110m admin 0 dünya sınırları, public domain: [kaynak](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_admin_0_countries.geojson). De facto sınırlar; politik görüş değildir.
- Dünya Bankası WDI reel GSYH büyümesi ve TÜFE enflasyonu: gerçek son mevcut yıllık değer/yıl; canlı ülke risk skoru değildir. Resmî Federal Reserve RSS basın açıklamaları; GDELT haber akışı erişilemediğinde eksik olarak gösterilir. Canlı çatışma, nakliye, ülke risk puanı bağlantısı kurulmamıştır.
- Tek ortak kaynak: `intelligence/snapshot.json`; makro gözlem hem AI hem dünya ekranına gider. Ülke ve haber göstergeleri otomatik trading sinyali yapılmaz.
- Spot, USD-M, COIN-M sözleşme kimliği ayrıdır. Puan 0–100 yönsel araştırma ön puanı (50 nötr), risk olasılığı veya getiri tahmini değildir. Gerçek günlük kapanış eksikse boş. Ajan raporu/nihai puan hazır değil. Makro araştırması doğrulanmış tahmin modeli değildir. Gizli veriler, gerçek emirler, işlem günlükleri kullanılmaz.
- Model bağlantısı isteğe bağlı: [TradingAgents](https://github.com/TauricResearch/TradingAgents) Apache-2.0, referans sürüm d25ed9596a620534371509bad36966af32d732e0. `agent_adapter.py` bu sürümün gerçek headless JSONL sözleşmesine uygun, kaynak içeren sonuçları kabul eder; model yapılandırılmadan, CLI kurulmadan ve ayrıca model kullanım bütçesi onaylanmadan çağrı yapmaz. Sonuç formatı henüz gerçek sağlayıcıyla çalıştırılmadı; yalnız sözleşme testi. Her model raporu kaynaklarıyla ve tarihiyle ayrı araştırma olarak saklanır, botlara gönderilmez.
- Synaptra yaklaşımından bağımsız gelecek araştırma: 7/30 günlük yön tahminlerinin ileriye bakmayan gözlem ve maliyetli model değerlendirmesi. Şimdilik otomatik model eğitimi yok.

## Günlük üretim
`daily-pair-research/collect.py` 04:00 TSİ sonrasında çalışan sunucuda 3 saniye aralıkla, en çok belirlenen adette açık kaynak mum istekleri yapar. 418/429 geldiğinde durur; mevcut kayıtları silmez. Sunucu işi tarayıcıda tekrar edilmez.
```
python daily-pair-research/collect.py --cache /var/lib/pusula-research/cache --limit 50 --interval 3
python daily-pair-research/prototype.py --cache /var/lib/pusula-research/cache --macro /var/lib/pusula-research/macro.json --output /var/lib/pusula-research/pairs.json
python intelligence/refresh.py --cache /var/lib/pusula-research/cache --macro /var/lib/pusula-research/macro.json --pairs /var/lib/pusula-research/pairs.json --output intelligence/snapshot.json
```
İlk deneme 50'lik partilerle. 2.257 paritenin tamamının her gün taranması için onaylı, sürekli çalışan sunucu ve veri bütçesi gerekir. Aynı günün eksik mumları devam eden partilerde tamamlanır. Kaynak kısıtı, kullanıcı bilgisayarı kapalı veya model sağlayıcı kurulmamışsa eksik veri olarak görünür. Günlük cron henüz üretime bağlanmadı; bu prototip kayıtlı gerçek snapshot'ı okur.

## Canlı haber akışı
Yedi resmî RSS/Atom kaynağı (Fed, ECB, BoJ, BoE, TCMB, BM basın ve UK FCDO) mevcut alarm Worker'ında bağımsız olarak 3 dakikada bir kontrol edilir. Açık dünya panosu 45 saniyede okur, manuel yenilenebilir. Kaynağın yayım/güncelleme saati, son başarılı kontrol ve hata görünür; erişilemeyen akışın önceki haberleri saklanır. Son dakika seçimi, yeni ve 15 dakikadan genç kaynak zamanına sahip resmî başlıklardaki belirli anahtar kelimelere dayanır, tüm dünya olaylarını veya anlık yayım bildirimi garantisini vermez. İlk başarılı tarama bildirim üretmez. Cihaz bazında kullanıcı açar ve istediği kadar bağlı bölgeyi seçer; boş seçim tüm bağlı bölgeler. Bildirim için mevcut push aboneliği gerekir; iOS'ta ana ekrana eklenmiş web uygulaması ve izin gerekir. Yeni haber hiçbir emri tetiklemez.
