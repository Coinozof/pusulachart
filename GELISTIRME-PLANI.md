# PusulaChart gelişim planı

Karşılaştırma tarihi 4 Aralık 2026. PusulaChart başlangıç sürümü `bfee66e`. TradingView tarafında Supercharts ve ilişkili resmî belgeler referans alındı.

Hedef, PusulaChart'ta aynı grafik iş akışlarını güvenilir biçimde tamamlayabilmek. Kabul ölçüleri gerçek mum verisi, aynı girdiyle tekrarlanabilir sonuçlar, akıcı etkileşim, kalıcı çalışma alanı ve anlaşılır hata durumlarıdır. PusulaChart'ın kendi arayüzü, Türkçe akışı ve tek HTML teslim biçimi korunarak ilerlenir. TradingView'in tüm Pine dilini, veri kapsamını veya entegrasyonlarını kapsama iddiası ancak bunlara ait testler ve erişim koşulları sağlandığında değerlendirilir.

## Karşılaştırma

| Bölüm | PusulaChart bugün | TradingView referansı ve açığı kapatma hedefi |
| --- | --- | --- |
| Piyasa verisi | Binance Spot ve vadeli uçları, seçili spot/CFD ve Worker kaynakları, sayfalı geçmiş ve oturum önbelleği | Kaynak, seans, gecikme ve geçmiş kapsamı kullanıcıya açık olmalı. Aynı borsa, sözleşme, seans ve mum sınırlarıyla OHLCV karşılaştırılabilmeli. Hisse verisinin borsası ve seans kapsamı fiyatı değiştirebilir. [Veri kapsamı](https://www.tradingview.com/data-coverage/) |
| Grafik ve çoklu düzen | Canvas, göstergeli alt paneller, yakınlaştırma ve kaydırma, bir etkileşimli ana grafik ve diğer bölümlerde önizlemeler | Bağımsız zaman aralığı, ölçek ve gösterge durumuna sahip paneller. Sembol, zaman dilimi, imleç ve tarih aralığı eşitlemesi ayrı ayrı seçilebilir olmalı. [Çoklu grafik eşitlemesi](https://www.tradingview.com/support/solutions/43000629992-how-to-sync-the-charts-of-my-layout/) |
| Çizimler ve çalışma alanı | Çizim araçları, nesne listesi, şablon, otomatik kayıt ve JSON yedeği | Çizimin hangi grafikte, sembolde ve düzende görüneceği seçilebilmeli. Kayıt geri yükleme, cihazlar arası birleştirme ve çatışma senaryoları sınanmalı. [Düzenler ve çizimler](https://www.tradingview.com/support/solutions/43000746975-tradingview-layouts-a-quick-guide/) |
| Göstergeler ve Pine | Yerel Pine yorumlayıcısı, düzenleyici, MTF göstergeler ve PusulaChart'a özel veri kaynakları | Canlı mum ve kapanış yürütme kuralları, üst/alt zaman dilimi, oturum boşlukları ve desteklenmeyen özellikler ölçülebilmeli. Uyumluluk, onaylanan yapı listesiyle gösterilmeli. [Pine yürütme modeli](https://www.tradingview.com/pine-script-docs/language/execution-model/) |
| Bar Replay | Aktif grafikte yüklü mumlarla oynatma, hız ve tek adım | Tarihe gitme, eski veriyi sayfalama, oturumu sürdürme, birden fazla grafik ve gelecek verisini sızdırmayan MTF hesapları. [Bar Replay](https://www.tradingview.com/support/solutions/43000712747-bar-replay-how-and-why-to-test-a-strategy-in-the-past/) |
| Strateji testi ve işlem günlüğü | Tarih filtresi, işlem listesi, başarı grafiği, ücret/kayma/fonlama ayarları, risk hesaplayıcı | Emir türü, fiyat boşluğu, kısmi çıkış, mum içi sıralama ve alt zaman dilimiyle gerçekleşme kuralları görünür ve doğrulanabilir olmalı. [Strateji ve broker emülatörü](https://www.tradingview.com/pine-script-docs/concepts/strategies/) |
| Alarmlar | Cihaz eşleştirme, web push, Telegram/Discord, desteklenen sunucu fiyat ve RSI kuralları | Alarm türü ve değerlendirme yeri görünür olmalı. Mum kapanışı, yinelenen olaylar, teslimat geçmişi ve izleme listesi koşulları için sabit testler gerekli. [TradingView alarmları](https://www.tradingview.com/support/solutions/43000520149-introduction-to-tradingview-alerts/) |
| Radar, listeler ve etkinlikler | Parite listeleri, göstergeye dayalı radar, haberler ve ekonomik takvim | Daha geniş ve belgelenmiş sembol evreni, sonradan açılabilen filtre setleri, eksik veri durumu, listeye aktarım ve CSV dışa aktarma. [TradingView tarayıcıları](https://www.tradingview.com/support/solutions/43000718885-tradingview-screeners-walkthrough/) |
| İşlem simülasyonu | Risk hesaplayıcı, strateji çıktıları ve işlem günlüğü | Grafikten simülasyon emri, bekleyen emirler, pozisyon geçmişi ve işlem günlüğü birlikte çalışmalı. Gerçek aracı kurum bağlantısı ayrı ürün kararıdır. [Paper Trading ve broker akışı](https://www.tradingview.com/support/solutions/43000756695-how-to-trade-on-tradingview/) |

## Beş saatlik çalışma oturumları

Her satır bir oturum için üst kapsamı gösterir. Süreler planlama tahminidir, kredi kullanımı garantisi değildir. Önerilen dağılım 30 dk ölçüm ve kapsam, 150 dk uygulama, 80 dk test, 40 dk yayın ve sonraki oturum notları. Kredi azalırsa sıradaki davranışı başlatmadan önce son doğrulanan noktayı kaydet.

| Sıra | Modül | Oturum sonunda doğrulanacak çıktı |
| --- | --- | --- |
| 1 | Binance Spot canlı mum bütünlüğü | Kesinti sonrası gerçek REST mumlarıyla boşluğu kapat. Kapanmamış mumun son değerini düzelt. Hatalı paket, eksik sayfa, yeniden bağlanma ve sembol değişimi testleri. |
| 2 | Veri kaynağı ve tarihsel kapsam | Binance Spot, vadeli ve örnek bir Worker sembolü için aynı kaynakla OHLCV fark tablosu. Kaynak, gecikme ve geçmiş kapsamını göster. |
| 3 | Grafik akıcılığı | 320 px, 390 px ve masaüstü için yükleme, tekerlek, kaydırma ve alt panel ölçüm senaryoları. Test cihazı ve veri sayısıyla önce/sonra değerlerini kaydet. |
| 4 | Çizim ve çalışma alanı | Çizim sahibi, sembol ve düzen kurallarını belirle. Yenileme, geri al, yedekle ve eski sürümden geri yükleme senaryolarını doğrula. |
| 5 | Çoklu grafik eşitlemesi | Önce iki etkileşimli grafik. Bir panel diğerinin verisini ve ölçeğini bozmadan çalışmalı. Sembol ve zaman dilimi eşitlemesi açılıp kapanabilmeli. |
| 6 | Çoklu grafik imleç ve gezinme | Saat, imleç, tarih aralığı ve panel büyütmesini sınayıp dört panelin performansını ölç. |
| 7 | Pine ve MTF temeli | RSI, EMA, ARSI MTF, CZF ve OI örneklerinde aynı OHLCV üzerinden kapanış sonuçlarını karşılaştır. Bilinmeyen işlevleri tanılayan hata ekle. |
| 8 | Pine canlı yürütme | Yenileme sonrası sinyal tutarlılığı, açık mum değişiklikleri, boş seanslar ve alarm koşullarını doğrula. |
| 9 | Replay ve tarih aralığı | Tarihten başlat, ilerlet, geri git ve oturumu sürdür. MTF verisi seçili kapanışın sonrasını kullanmamalı. |
| 10 | Backtest emir kuralları | Piyasa, limit ve stop emirleri, açılış boşluğu, çift temas ve masraflar için beklenen dolum tablosu. Alt zaman dilimini ayrı kabul testiyle ekle. |
| 11 | Backtest raporu ve günlük | Aynı strateji ve veri sürümünde yeniden çalıştırılabilir rapor, işlem listesi ve dışa aktarma. |
| 12 | Sunucu alarmları | Desteklenen fiyat ve kapanış kuralları, tekrarları engelleme, teslimat kaydı, arka planda ve kilitli gerçek cihazda test. Ardından izleme listesi koşullarına genişlet. |
| 13 | Radar, listeler ve etkinlikler | Kaydedilen filtreler, eksik veri satırları, izleme listesine aktarım ve filtrelerin masaüstü/mobil testi. |
| 14 | Cihaz eşitleme | Kullanıcıya ait düzen ve listelerde sürüm, birleştirme, geri yükleme ve çevrimdışı değişiklik testleri. |
| 15 | Simülasyon işlemleri | Grafikten deneme emri, pozisyon ve işlem geçmişinin günlüğe akması. Açık pozisyon ve gerçekleşen P&L kontrolü. |
| 16 | Canlı grafik performansı | 1.000 mumluk senaryoda açık mum güncellemelerinin iş yükünü azalt. Canlı fiyat, tekerlek, sürükleme ve alt ölçek çizimlerinde 32 ms p95 hedefini yeniden doğrula. |
| 17 | İlk fiyat çizimi | İlk fiyatı Pine hesaplarından önce göster. İzleme listesi rozetinin açılış maliyetini düşür. Geç kalan zaman dilimi yanıtlarını ve gösterge çıktılarını doğrula. |
| 18 | Zaman ekseni ve mobil açılış | Tarih etiketlerini görünüm değişene kadar yeniden kullan. Zaman dilimi isteğini ayar kaydından önce başlat. İlk fiyat ve arka plan yükü ölçümlerini tekrarla. |
| 19 | Özel Pine hesapları | Özel gösterge ve stratejileri grafik çiziminden çıkar. Çıktıları, canlı fiyat güncellemelerini, çoklu zaman dilimini ve Worker desteği olmayan tarayıcıyı doğrula. |
| 20 | Parite geçişi ve bağlantı durumu | Açılış ve parite değişimi mesajını grafikten kaldır. Kayıtlı mumları bekletmeden kullan. Başarısız veri adresinden yedeğe geçişi ve parite doğruluğunu sına. |
| 21 | Gösterge çizim yükü | Panel dışında kalan Pine nesnelerini çizimden çıkar. Gösterge mumlarını görünür aralıkta bul. Çizim sonucu ve imleç davranışını doğrula. |
| 22 | Göstergeli açılış | İlk fiyatı göster, açılış çizimini kısa adımlara yay ve Pine hesaplarının çizimle aynı anda oluşturduğu işlemci yükünü azalt. Referans senaryoda 32 ms p95 hedefini sına. |

Piyasa verisi lisansı, abonelik/uygulama erişimi, gerçek broker entegrasyonu ve sunucuya yönelik yetki değişiklikleri ilgili oturumda ayrıca ele alınır. Her yayında gerçek sağlayıcı adları kullanılır, simülasyon ve canlı veri durumları ayırt edilir ve daha önce doğrulanan temel akışlar tekrar sınanır.

Başarı ölçütleri örnek veri kümesine bağlanır. Kesintiden sonra doğrulanan Binance Spot serisinde eksik veya tekrar eden zaman damgası kalmamalı. Aynı sağlayıcı ve seansla yapılan OHLC karşılaştırmasında açık, yüksek, düşük ve kapanış farkı en fazla bir fiyat adımı olmalı. Hacim aynı birimde karşılaştırılmalı. Grafik performansı için 1.000 mum içeren referans senaryoda 95. yüzdelik çizim süresi hedefi 32 ms. Cihaz ve tarayıcı bilgisi ölçümle birlikte kaydedilir. Replay ve backtest'te aynı veri kesiti ve ayarlar aynı sinyal ve işlem listesini vermeli.

## İlerleme

- **Oturum 1, ilk yayın.** Binance Spot akışında arada eksik mum veya bekleyen kapanış varsa yeni mum geçici olarak tutulur. REST'ten gelen ardışık mumlar eklenir ve canlı akışın son mumu kurtarma tamamlanınca gösterilir. Bağlantı durumu kullanıcıya iletilir. Birim testlerini `node --test tests/spot-recovery.test.mjs` ile çalıştırın. [Binance mum akışı](https://developers.binance.com/docs/binance-spot-api-docs/web-socket-streams)
- **Oturum 2, veri kaynağı ve tarihsel kapsam.** Günlük ve haftalık Worker istekleri doğrulanmış zaman aralığıyla açılıyor. Kaynağın mum aralığı yanlışsa yanıt reddediliyor. Veriye eklenen seans içi fiyat işaretleri ayrı mum olarak işlenmiyor. **Ayarlar → Veri kaynakları → Grafikteki veri** bölümü kaynak, durum, aralık, yüklenen geçmiş, mum başlangıcı ve sağlayıcının verdiği zaman bilgilerini gösteriyor. Birim testleri `node --test tests/*.test.mjs` ile çalışır.
- **Oturum 3, grafik akıcılığı.** Kütüphanedeki özgün CZF, OI, SMA ve RSI grafik hesapları arka planda çalışıyor. Aynı göstergeden bekleyen güncellemeler birikmeden son mum işleniyor. CZF ayrı bir iş parçacığı kullandığı için diğer göstergeler onun bitişini beklemiyor. Zaman dilimi değişirken fiyat grafiği önceki görüntüyü veri gelene kadar tutuyor. Ölçümler aşağıdadır.
- **Oturum 4, çizim ve çalışma alanı.** Adlı düzenler bütün paritelerin çizimlerini saklar. Çizim ayarlarında kapsam aynı düzendeki parite veya tek panel olarak seçilebilir. Geri alma geçmişi düzen ve pariteye bağlıdır. Eski düzenler, otomatik kayıtlar ve JSON yedekleri test edildi.
- **Oturum 5, çoklu grafik eşitlemesi.** Yan yana ve alt alta ikili düzende her fiyat grafiği kendi görünümünü, ölçeğini, paritesini ve zaman dilimini kullanır. Parite ve zaman dilimi eşitlemesi bağımsız açılır ve kapatılır. Görünümler ile eşitleme tercihleri düzen kayıtlarına ve JSON yedeğine dahil edilir.
- **Oturum 6, çoklu grafik imleç ve gezinme.** İki, üç ve dört grafikli düzenlerde paneller bağımsız kaydırılıp yakınlaştırılabilir. İmleç ve tarih aralığı eşitlemesi ayrı ayrı seçilir. Panel tek başına büyütülüp aynı düzene dönülebilir.
- **Oturum 7, Pine ve MTF temeli.** Üst zaman dilimi verisi onaylandığı grafik mumunda görünür. Alt zaman dilimi istekleri ilgili grafik mumunun içindeki veriyi kullanır. Pine editörü bilinen destek dışı komutların adını ve satırını gösterir. Kapanış karşılaştırmalarının kapsamı aşağıdadır.
- **Oturum 8, Pine canlı yürütme.** Açık mum değiştikçe Pine hesapları güncellenir. Kapanışa bağlı işaretler ve alarmlar onaylı mumla işlenir. Pine alarmı için son tetiklenen mum ve kayıt kimliği saklanır.
- **Oturum 9, Replay ve tarih aralığı.** Aktif zaman diliminde tarihe ve saate gidilebilir. Oynatma konumu ile hız tarayıcıda saklanır. Pine ve diğer grafiklerdeki fiyat önizlemeleri seçili kapanışla sınırlanır.
- **Oturum 10, backtest emir kuralları.** Piyasa, limit, stop ve stop-limit emirleri kronolojik fiyat hareketiyle işlenir. Alt zaman dilimi seçeneği, kapsadığı mumları ve OHLC ile tamamlanan bölümü raporda gösterir.
- **Oturum 11, backtest raporu ve işlem günlüğü.** Rapor ve CSV indirilebilir. Aynı mumlar ve ayarlarla sonuç yeniden hesaplanıp doğrulanabilir. Kaydedilen testler günlüğün Backtest sekmesinden açılır.
- **Oturum 12, sunucu alarmları.** Binance Spot fiyat kapanışı ve izleme listesi kuralları, tekil olay kaydı, teslimat durumu ve gecikmeli kilit ekranı testi eklendi. Fiziksel iPhone doğrulaması bekliyor.
- **Oturum 13, radar, listeler ve etkinlikler.** Filtre setleri tarama listesi, piyasa ve zaman dilimiyle birlikte saklanır. Eşleşmeler seçilerek izleme listesine eklenebilir. Eşleşmeler ve eksik veri satırları CSV olarak indirilebilir. Takvim ülke ve önem seçimlerini saklar ve kaynak kesintisini gösterir.
- **Oturum 14, cihaz eşitleme.** Adlı grafik düzenleri, çizimler ve izleme listeleri tek kullanımlık bir kodla bağlanan cihazlarda eşitlenir. Çevrimdışı düzenlemeler yeniden bağlanınca birleşir. Geçmiş bir sürüm geri yüklenebilir.
- **Oturum 15, simülasyon işlemleri.** Grafikten piyasa, limit ve stop giriş emirleri verilebilir. Bekleyen emirler ve açık pozisyonlar İşlemler panelinden yönetilir. Kapanışlar ve net sonuçlar İşlem günlüğüne kaydedilir.
- **Oturum 16, canlı grafik performansı.** Aynı açık mumdaki ara fiyat güncellemeleri gösterge iş sırasına birleştirilerek girer. Son mum ve gösterge değerlerinin doğruluğu denetlendi. Canlı çizim üç genişlikte de 32 ms hedefinin altında ölçüldü.
- **Oturum 17, ilk fiyat çizimi.** Piyasa veri isteği daha erken başlar. İlk fiyat Pine hesaplarından önce çizilir. İzleme listesi rozeti alarm ve strateji desteğini Pine kaynak kodundan belirler. Geç kalan istek yeni zaman diliminin grafiğine yazamaz.
- **Oturum 18, zaman ekseni ve mobil açılış.** Aynı mumun fiyatı güncellenirken tarih etiketleri ve metin ölçüleri yeniden kullanılır. Yeni zaman dilimi isteği tarayıcı ayar kaydından önce başlar. Web sürümü HTML indirmesinde doğrudan sayfanın dosyasını kullanır.
- **Oturum 19, özel Pine hesapları.** Grafik üzerindeki standart Pine gösterge ve stratejileri Worker’da çalışır. İzleme listesi de standart betiklerin sinyal hesabında Worker kullanır. Grafikten kaldırılan betiklerin hesap kayıtları temizlenir. İlk fiyat çizimi ve canlı mum çıktısı üç genişlikte sınandı.
- **Oturum 20, parite geçişi ve bağlantı durumu.** Bağlantı durumu üstteki canlı veri simgesine taşındı. Mum isteği ayar kaydından önce başlar ve reddedilen istek yedek adrese hemen geçer. Kayıtlı fiyat çizildiyse canlı yanıt ek çizim beklemesine girmez.
- **Oturum 21, gösterge çizim yükü.** Panelin tamamen dışında kalan kutular ve çizgi parçaları Canvas’a gönderilmez. Gösterge mumları ve seçili OI mumu sıralı aramayla bulunur. İmleç Canvas’ı yalnızca çizilmiş bir işaret temizleneceği zaman silinir.
- **Oturum 22, göstergeli açılış.** Fiyat ve gösterge çizimleri açılışta adım adım hazırlanır. Tamamlanan görüntü ekrana tek seferde aktarılır. Pine işçileri açılış hesapları sırasında işlemciyi kısa aralıklarla bırakır.

### Oturum 2 ölçüm kaydı

4 Aralık 2026 tarihli doğrudan sağlayıcı yanıtları, aynı yanıtı kullanan PusulaChart yükleme yoluyla karşılaştırıldı. Son mum örneğe alınmadı. Tablodaki sayılar karşılaştırılan mum adetleridir. Tüm karşılaştırmalarda maksimum açılış, yüksek, düşük, kapanış ve hacim farkı **0** çıktı.

| Sağlayıcı ve sembol | 5 dk | 30 dk | 4 sa | 1 gün |
| --- | ---: | ---: | ---: | ---: |
| Binance Spot BTCUSDT | 119 | 119 | 119 | 119 |
| Binance USDⓈ-M BTCUSDT.P | 119 | 119 | 119 | 119 |
| Pusula Veri THYAO.IS | 120 | 120 | 120 | 120 |

- THYAO.IS için 4 saatlik sonuç, sağlayıcının 60 dakikalık mumlarının mevcut UTC sınırlarında birleştirilmesiyle elde edildi. Ölçüm PusulaChart'taki bu birleştirmeyi ve ham değerleri doğrular. TradingView ile seans ve düzeltme ayarı eşleşen ayrı bir veri kesiti, sağlayıcılar arası karşılaştırma için gerekir.
- Worker'ın `max` yanıtı THYAO.IS için aylık, AAPL için yaklaşık üç aylık aralığa geçti. Günlük ve haftalık ilk istekte beş yıllık aralık, geçmişi uzatma isteğinde on yıllık aralık denendi. AAPL aylık grafiğinde, doğrulanabilen on yıllık yanıt kullanıldı. Bu aralıklar kaynak sorgusunun sınırlarıdır. Gerçekte yüklenen ilk ve son mumun tarihleri ekranda gösterilir.
- Worker örneklerinde kesin mum kapanış saati ve kaynak gecikmesi bilgisi bulunmuyordu. Arayüz, son mumun başlangıcını, kaynak fiyat saatini ve uygulamanın yanıtı alma saatini ayrı gösterir. [Binance piyasa verisi uçları](https://developers.binance.com/docs/binance-spot-api-docs/rest-api/market-data-endpoints)

### Oturum 3 ölçüm kaydı

Önceki sürüm `57f55e9` ve bu sürüm, Debian 13 üzerinde Chromium 156.0.8078.79 ile karşılaştırıldı. Test ortamı üç mantıksal işlemciye sahipti ve Chromium'da işlemci hızı iki kat yavaşlatıldı. Üç ekran boyutu da masaüstünde taklit edildi. Senaryo 1.000 üretilmiş BTCUSDT 4 saatlik mumu, CZF, OI, SMA, RSI ve 80 ms yapay ağ gecikmesi kullanır. Alarm ve backtest kapalıdır.

Tabloda süreler milisaniyedir. İlk fiyat ve 4 saatten 30 dakikaya geçiş uçtan uca sürelerdir. Diğer sütunlar ana çizim çağrısının 95. yüzdeliğidir.

| Görünüm | İlk fiyat | 4 sa → 30 dk | Yükleme p95 | Tekerlek p95 | Sürükleme p95 | Alt ölçek p95 | Canlı güncelleme p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1366 × 768 | 2324,4 → 541,0 | 1382,0 → 163,9 | 1752,2 → 71,8 | 106,9 → 15,3 | 10,4 → 10,3 | 7,6 → 7,5 | 1297,0 → 30,6 |
| 390 × 844 | 1617,4 → 280,8 | 1441,9 → 140,7 | 1317,3 → 30,4 | 9,0 → 6,9 | 9,7 → 5,6 | 5,3 → 4,8 | 1327,9 → 11,0 |
| 320 × 640 | 1635,7 → 283,6 | 1217,8 → 158,7 | 1343,9 → 25,5 | 6,3 → 8,3 | 5,5 → 5,9 | 6,3 → 5,0 | 1315,3 → 26,2 |

- Tekerlek, sürükleme, alt ölçek ve canlı güncelleme üç görünümde de 32 ms hedefi içinde kaldı. Masaüstünde ilk yükleme sırasındaki çizim p95 değeri 71,8 ms ölçüldü.
- İlk fiyat çiziminden sonra göstergeler arka planda tamamlandı. Testin başından tüm göstergelerin sonuçları hazır olana dek ölçülen süre 2,34–3,08 sn idi. Tarayıcı testi 22 fiyat güncellemesinden sonra dört göstergenin çıktısını ana Pine motoruyla karşılaştırır. OI örneğinde 173 gösterge mumu vardır.
- Göstergelerin düzenlenmiş sürümleri, alarm ve strateji hesaplamaları mevcut yürütme yolunu kullanır. Web Worker kullanılamadığında özgün göstergeler de aynı yolu kullanır.

Tekrar ölçmek için Chromium ve Node.js 24 ile depo kökünde aşağıdaki komutları çalıştırın. `CHROMIUM` değişkeni farklı bir Chromium konumu seçer.

```sh
git show 57f55e9:index.html > /tmp/pusula-chart-before.html
node tests/chart-performance/run.cjs /tmp/pusula-chart-before.html
node tests/chart-performance/run.cjs
node --test tests/*.test.mjs
```

### Oturum 4 çalışma alanı ve geri yükleme kaydı

- Kayıt öncesi çizimler **Ana çalışma alanı** altında açılır. Yeni bir düzen kaydedildiğinde çalışma alanının çizimleri o düzene kopyalanır. **Aç** düzenin son onaylanan çizimlerini gösterir. **Kayda dön** düzendeki çizimler kayıt anından beri değiştiğinde görünür ve kaydedilmiş çizimleri geri getirir. Geri yükleme, açık paritedeki Geri Al işlemiyle tersine çevrilebilir.
- **Çizim ayarları → Görünürlük → Grafik kapsamı** altında tek panel veya aynı düzendeki mevcut parite seçilir. Kapsam aktif grafikte ve pasif panel önizlemesinde uygulanır. Çizim alarmları çizimin oluşturulduğu çalışma alanındaki onaylanmış koordinatları okur.
- Eski tek pariteli otomatik kayıt, kaydettiği pariteyi geri yükler ve diğer paritelerin çizimlerini korur. JSON yedeğinde eski çizimler ve yeni çalışma alanları birlikte geri yüklenebilir. Aktif çalışmanın yeri ve onaylanan çizimler yenilemede korunur. Geri al geçmişi açık oturumda tutulur. Cihaz eşitleme oturum 14 kapsamındadır.
- Chromium, 1366 × 768, 390 × 844 ve 320 × 640 boyutlarında çizim oluşturma, yarım kalan sürüklemeyi iptal etme, eski düzen ve otomatik kayıt, panel kapsamı, pariteler arası geri alma, JSON geri yükleme ve yenileme senaryolarını geçti. 320 px performans tekrarında canlı çizim p95 değeri önceki sürümde 44,6 ms, bu sürümde 36,1 ms ölçüldü. Bu tekrarda 32 ms hedefinin üzerinde kalındı.

Tarayıcı akışını tekrar çalıştırmak için depo kökünde aşağıdaki komutu kullanın.

```sh
node tests/chart-performance/run.cjs index.html tests/drawing-workspace/scenario.js tests/drawing-workspace/seed.js
```

### Oturum 5 çoklu grafik doğrulaması

- **Grafik yerleşimi → Eşitle** bölümünde **Parite** ve **Zaman dilimi** seçenekleri vardır. Bir seçenek açıldığında etkin panelin ilgili değeri diğer açık panellere uygulanır. Kapatıldığında o anda görünen değerler kalır ve sonraki değişiklikler bağımsız yapılır.
- İkili düzende iki fiyat grafiğinde ayrı yakınlaştırma, kaydırma ve fiyat ölçeği vardır. Logaritmik ve yüzde ölçeği gibi tercihler de panel bazında saklanır. İkinci grafiğin fiyat eksenine çift tıklamak kendi ölçeğini sıfırlar. Panel başlığından etkinleştirilen grafik gösterge ve çizim araçlarını açar. Aktif olmayan farklı parite veya zaman dilimi yeni istekte en fazla 500 mumu gerçek piyasa kaynağından alır ve açıkken yaklaşık 15 saniyede bir yeniler.
- Chromium'da 1366 × 768, 390 × 844 ve 320 × 640 boyutlarında ayrı BTC, ETH ve SOL verileri, her iki eşitleme anahtarı, geç dönen veri yanıtı, fare ve dokunma hareketleri, ölçekler, düzen geri yükleme ve yenileme sınandı. Önceki çizim ve çalışma alanı akışları da tekrar çalıştırıldı. Tek grafikte 320 px canlı çizim p95 tekrarı önceki sürümde 39,2 ms, bu sürümde 48,1 ms ölçüldü. Bu tekrar 32 ms hedefinin üzerinde kaldı.

```sh
node tests/chart-performance/run.cjs index.html tests/split-sync/scenario.js tests/split-sync/seed.js
```

### Oturum 6 dört grafik doğrulaması

- **Grafik yerleşimi → Eşitle → İmleç** panellerin zaman işaretini aynı tarihte gösterir. Zaman etiketi, grafikte seçili saat dilimini kullanır. **Tarih aralığı** seçili olduğunda kaydırma ve yakınlaştırma, diğer panellerin görünür tarih aralığını eşitler. Panelin paritesi, zaman dilimi ve fiyat ölçeği kendi ayarlarında kalır. Eksik geçmiş için sağlayıcıdan en fazla dört sayfa istenir.
- **Grafiği büyüt** düğmesi paneli çalışma alanına yayar. Aynı düğme veya **Esc** önceki yerleşimi açar. Gösterge ve çizim araçları etkin panelde kullanılır.
- Test dört farklı parite ve zaman diliminde fareyle gezinme, fiyat grafiğini yeniden çizmeden imleç eşitleme, eksik geçmişi tamamlama, panel büyütme, görünür aralığın eşitlenmesi ve yenilemeyi kapsadı. Test verileri üretilmiş mumlardan oluşur. Göstergeler kapalıdır ve Chromium işlemciyi iki kat yavaşlatır. P95 sütunları yakınlaştırma sırasında ölçülen çizim çağrılarıdır. Arka plan sütunu üç fiyat panelinin toplu çizim süresidir.

| Görünüm | Etkin grafik p95 | Diğer üç panel p95 |
| --- | ---: | ---: |
| 1366 × 768 | 5,5 ms | 2,8 ms |
| 390 × 844 | 3,6 ms | 1,6 ms |
| 320 × 640 | 2,1 ms | 1,4 ms |

```sh
node tests/chart-performance/run.cjs index.html tests/split-navigation/scenario.js tests/split-navigation/seed.js
```

### Oturum 7 Pine kapanış doğrulaması

Hesaplar sabit üretilmiş verilerde, aynı mumlar üzerinde çalışan bağımsız formüllerle karşılaştırıldı. Üst ve alt zaman dilimi eşlemesi, boşluklar, erken kapanan seanslar ve yalnızca çağrıldığında ilerleyen yerel seri geçmişi ayrıca sınandı. Canlı borsa akışındaki TradingView sinyal tarihleri bu karşılaştırmanın dışındadır. [Pine zaman dilimi istekleri](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/) · [Pine yürütme modeli](https://www.tradingview.com/pine-script-docs/language/execution-model/)

| Gösterge | Grafik mumları | Karşılaştırılan sonuç |
| --- | ---: | --- |
| EMA ve RSI | 360 | EMA ve Wilder RSI değerleri |
| ARSI MTF | 1.800 saatlik | ARSI ve sinyal ortalamasının grafik, 30 dk, 4 sa ve 1 gün serileri |
| CZF | 360 adet 4 saatlik | Altı AVWAP çizgisi ve HH, LH, LL, HL pivot konumları |
| OI | 280 | İki harici sözleşmenin miktar ve USD bazlı mumları ile açık pozisyon değişimi |

Chromium 1366, 390 ve 320 px genişlikte Pine editörünün hatalı satırı seçmesini, geçersiz kodda kayıtlı göstergeyi korumasını ve kod düzeltilince grafiğin sonuç üretmesini doğruladı. Aynı genişliklerde arka plan ve ana Pine motorunun CZF, OI, SMA ve RSI çıktıları tekrar karşılaştırıldı.

```sh
node --test tests/*.test.mjs
node tests/chart-performance/run.cjs index.html tests/pine-editor/scenario.js tests/pine-editor/seed.js
node tests/chart-performance/run.cjs
```

### Oturum 8 canlı Pine doğrulaması

- Aynı açık mumun yeni fiyatları Pine hesaplarına uygulanır. ATR gibi türetilmiş değerler son mumun güncel yüksek, düşük ve önceki kapanışını kullanır. Normal seri değişkenleri son kapanmış durumdan yeniden hesaplanır. Açık mum, canlı kapanış ve tarihsel yükleme farklı çubuk durumları olarak işlenir. Mum içi güncellemeler arasında kalıcı `varip` değişkenleri için editör satır numarasıyla destek durumu gösterir. [Pine yürütme modeli](https://www.tradingview.com/pine-script-docs/language/execution-model/) · [Çubuk durumları](https://www.tradingview.com/pine-script-docs/concepts/bar-states/)
- Pine oturum saatlerinde verilen saat dilimi, haftanın günleri ve gece yarısını geçen seanslar değerlendirilir. Veri kaynağı gerçek kapanış saatini sağladığında `time_close` bu saati kullanır. Satır bulunmayan hafta sonu aralıklarına mum eklenmez. Üst zaman diliminde boşluklu seriler ancak kaynak mum onaylandığında görünür. [Pine seansları](https://www.tradingview.com/pine-script-docs/concepts/sessions/)
- Kapanışa ayarlı Pine alarmları mumun onaylanmasını bekler. Kayıt, kapanışın zamanını ve fiyatını kullanır. Önceki bir oturumda tetiklenen mumun tekrarlanması engellenir. Özel Pine kuralları açık PusulaChart oturumunda değerlendirilir. Yeniden bağlanmada son onaylanan mum değerlendirilir. Strateji emir alarmı simülasyonda gerçekleşen emirle tetiklenir. [Pine alarmları](https://www.tradingview.com/pine-script-docs/concepts/alerts/)
- Sabit mum ve harici seri testleri intrabar geri çekilmeyi, kapanış ve tarihsel verinin uyumunu, kısa seansı ve kapanışa bağlı stratejiyi kapsadı. Chromium 1366, 390 ve 320 px genişliklerde açık mum paketi, geciken onay, tekrar gönderilen paket, yeni mum ve tam sayfa yenilemesi adımlarıyla iki Pine kuralını doğruladı.
- Mevcut 1.000 mumluk grafik senaryosunda CZF, OI, SMA ve RSI ana işlem ile arka plan hesaplarında aynı çıktıları verdi. Canlı çizim p95 ölçümü üç genişlikte 50,8–60,5 ms aralığında kaldı. Bu tekrar plandaki 32 ms hedefinin üzerindedir.

```sh
node --test tests/*.test.mjs
node tests/chart-performance/run.cjs index.html tests/pine-live/scenario.js tests/pine-live/seed.js
```

### Oturum 9 Replay doğrulaması

- **Yeniden oynat → Tarih** ile grafikte ayarlı saat diliminden başlangıç seçilir. Mevcut sembol ve zaman dilimiyle yüklenen geçmiş sayfalanır. Kapalı seansa denk gelen bir seçimde kaynakta bulunan sonraki mum açılır. Veri kapsamı dışındaki seçimde tarih kartı hata gösterir. **Mum seç** ile grafikteki bir mum da başlangıç yapılabilir.
- Oynatma imleci, hız ve gösterge hesabının yüklü ilk mumu tarayıcıda saklanır. Sayfa yenilendiğinde Replay aynı mumda duraklatılmış olarak açılır. Canlı akışa dönüldüğünde piyasa verileri yeniden yüklenir.
- Pine üst zaman dilimi verisini kaynak mum kapanana kadar bekletir. Alt zaman dilimi dizileri yalnızca kapanmış aralıkları kullanır. Replay'de üst zaman diliminde `lookahead_on` da kaynak kapanışına bağlı çalışır. Diğer grafiklerin fiyat önizlemeleri ve Pine saati aynı kapanışa göre ilerler. TPO ve CME Gaps Replay sırasında canlı grafiğe ayrılır. [Bar Replay](https://www.tradingview.com/support/solutions/43000712747-bar-replay-how-and-why-to-test-a-strategy-in-the-past/) · [Pine veri istekleri](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/)
- Sabit verilerle her iki Pine yürütme yolunda üst zaman dilimi, alt zaman dilimi ve gecikmeli örnekler sınandı. Chromium'da 1366, 390 ve 320 px genişliklerde eski sayfa yükleme, tek mum ilerleme ve geri alma, hız, otomatik oynatma, sayfa yenileme ve canlıya dönme doğrulandı. Ayrı bir gerçek kaynak sorgusunda Binance Spot BTCUSDT'nin 4 saatlik üç mumu 31 Aralık 2024 UTC sonu sınırı içinde ve sıralı geldi. Kullanılabilen tarih aralığını piyasa kaynağının geçmişi belirler.

```sh
node --test tests/*.test.mjs
node tests/chart-performance/run.cjs index.html tests/replay/scenario.js tests/replay/seed.js
```

### Oturum 10 backtest gerçekleşme doğrulaması

**Strateji backtest → Emir gerçekleşmesi ve maliyetler** bölümünde **Grafik mumu (OHLC)** ve **Alt zaman dilimi** seçenekleri vardır. OHLC modelinde açılışa yakın uç önce ziyaret edilir. İki uç eşit uzaklıktaysa açık pozisyonun aleyhine olan uç önce gelir. Pozisyon yoksa düşük uç önce gelir. Stop ve hedefin sırası bu fiyat yoluna göre çıkar. Eski sonuçlar, iki seviyenin aynı mumda görülmesi veya stop-limit aktivasyonu gibi durumlarda değişebilir. [TradingView broker emülatörü](https://www.tradingview.com/pine-script-docs/concepts/strategies/)

| Senaryo | Sabit veride doğrulanan gerçekleşme |
| --- | --- |
| Piyasa emri, kayma 2 tik ve fiyat adımı 0,25 | Sonraki açılış 108 ise alış 108,50. Kapanışta gerçekleşme etkin ve kapanış 103 ise alış 103,50. |
| Uzun pozisyonun stopu 90, sonraki açılış 85 | İki tik kaymayla satış 84,50. |
| Uzun pozisyonun hedefi 110, sonraki açılış 116 | Limit satış 116. Limit emrine kayma uygulanmaz. |
| Alış stop-limit tetikleyicisi 106 ve limit 96 | Stop tetiklendikten sonra fiyat 96'ya dönerse aynı mumda alış yapılabilir. |
| Alış limiti 100 ve teyit 2 tik | Fiyat 99,50'ye ulaşınca alış 100 fiyatından yazılır. |
| Aynı mumda hedef 110 ve stop 90, açılış 105 | Örnek OHLC yolunda hedef 110 önce gelir. Doğrulanmış alt mum dizisinde fiyat önce 90'a indiğinde stop gerçekleşir. |

Komisyon, kayma ve tahmini fonlama net sonuca yansır. Fonlama bu modelde açılış tutarına uygulanan işlem başına tahmindir. Ayrı kısmi çıkış emirleri miktar ayırabilir ve karşı yönlü `strategy.order()` mevcut pozisyonu miktarı kadar azaltabilir. Özel OCA grupları, Pine trailing emirleri ve mum içi Pine yeniden hesaplaması için rapor kapsam uyarısı gösterir.

Alt mumlar aynı piyasa kaynağından sorgulanır. Bir alt mum dizisi ana mumun tamamını kesintisiz kapsadığında ve OHLC değerleri eşleştiğinde kullanılır. Diğer mumlar grafik OHLC modeliyle işlenir. Ayrıntılı geçmiş sorgusu en yakın 200.000 alt zaman dilimi aralığını kapsar. Gerçek kaynak kontrolünde 31 Aralık 2024 20:00 UTC Binance Spot BTCUSDT 4 saatlik mum, sekiz 30 dakikalık mumla eşleşti.

Chromium'da 1366, 390 ve 320 px genişliklerde strateji panelinden iki gerçekleşme modeli, alt mum kapsam sayısı, maliyetli net sonuç ve işlem tablosu doğrulandı.

```sh
node --test tests/*.test.mjs
node tests/chart-performance/run.cjs index.html tests/backtest-orders/scenario.js tests/backtest-orders/seed.js
```

### Oturum 11 rapor ve işlem günlüğü doğrulaması

- **Strateji backtest → Raporu indir** bütün test girdilerini JSON olarak saklar. Pakette grafik mumları, mevcut alt mumlar, stratejinin kullandığı harici seriler, ayarlar ve veri kimliği bulunur. **Rapor dosyası aç** aynı veriyle işlemleri, özkaynağı ve diğer sonuçları yeniden hesaplayıp kayıtlı sonuç kimliğiyle karşılaştırır. Pine saati testte son seçili mum kapanışına sabitlenir. Rapor aynı motor sürümünü ve kütüphanedeki aynı strateji kodunu gerektirir.
- **CSV indir** kapalı işlemlerin miktarını, giriş ve çıkış zamanlarını ve fiyatlarını, brüt ve net sonucu, komisyonu, tahmini fonlamayı ve çıkış nedenini verir. Saatler UTC olarak, sayılar tam hesaplanan değerleriyle yazılır. Birinci satır sütun adlarını içerir.
- **Günlüğe kaydet** raporu o tarayıcıda saklar. **İşlem günlüğü → Backtest** sekmesinde kapalı işlemler ayrı görülür, rapor yeniden çalıştırılabilir ve CSV indirilebilir. Aynı rapor kimliği tek kayıt olarak saklanır. Ana Tablo ve Birleşik sekmelerinin bakiyelerine backtest işlemleri eklenmez.
- Sabit verili Chromium senaryosu 1366, 390 ve 320 px genişliklerde JSON ve CSV dışa aktarmayı, değiştirilmiş veri ve strateji sürümünün reddini, tarayıcı arşivinde tekrar kaydı ve sayfa yenilendikten sonra değişen borsa verisine rağmen eski raporun aynı sonucu vermesini doğruladı. Alt mumlar ve eksik seri değerleri ayrı birim testlerinde sınandı.

```sh
node --test tests/*.test.mjs
node tests/chart-performance/run.cjs index.html tests/backtest-report/scenario.js tests/backtest-report/seed.js
```

### Oturum 12 sunucu alarmı doğrulaması

- **Alarm → Ayarlar → Cihazlar kapalıyken sunucuda izle** aynı Binance Spot paritesinde 1 dakikadan 1 haftaya kadar fiyat kapanışını veya desteklenen RSI kuralını değerlendirir. **Parite kapsamı** seçeneği, seçilen izleme listesindeki benzersiz Binance Spot sembollerine aynı eşiği ayrı ayrı uygular. Kapanmamış mum atlanır. Yakın geçmişte eksik mum varsa kuralın imleci eksik veri tamamlanana kadar bekler.
- **Kayıtlar** fiyatın veya mumun gerçekleştiği zamanı gösterir. Geçici gönderim hatası sonraki denetimde yeniden denenir. **Sağlayıcı kabul etti** sunucunun sağlayıcıdan başarılı yanıt aldığını, **Bu tarayıcıda gösterildi** servis çalışanının bildirimi yerel bildirim sistemine ilettiğini gösterir.
- **Alarm → Ayarlar → Kilit ekranı testi** yalnızca testin istendiği tarayıcı aboneliğine bildirim kuyruklar. En az 45 saniye geçtikten sonraki dakika denetimiyle gönderilir. Miniflare testi sayfa istemcisi olmadan zamanlayıcıyı ve şifreli gönderim isteğini sınadı. Fiziksel telefonun kilit ekranında gösterilmesi cihaz ve işletim sistemi ayarlarıyla doğrulanır. [iOS ve iPadOS Web Push](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- Mevcut fiyat alarmı, Telegram ve Discord sağlayıcı yanıtı, iki cihazlı eşleştirme ve geçmiş senaryoları yalıtılmış ortamda tekrar sınandı. Ek senaryolar eksik kapanış, yeniden deneme, yinelenen zamanlayıcı ve zamanlı test kapsamını içerir.

```sh
cd cloudflare
npm test
cd ..
node --test tests/*.test.mjs
node tests/chart-performance/run.cjs index.html tests/server-alarms/scenario.js tests/server-alarms/seed.js
```


### Oturum 13 Radar ve takvim doğrulaması

- Radar, tarama listesi seçilmediğinde Binance Spot, USDⓈ-M ve COIN-M işlem kataloglarını ve PusulaChart'ta tanınan diğer piyasaları kullanır. **Kripto · tüm kaynaklar** seçeneği bu kapsamı kriptoya daraltır. İzleme listesi seçilince tarama o listenin piyasa filtresine uyan pariteleriyle sınırlanır. BIST, ABD, Avrupa, Japonya, Çin ve Hong Kong, maden ve Forex kapsamı PusulaChart'ta tanınan sembollerden ve izleme listelerinden gelir. Tam borsa listesi kapsamı Binance katalogları için geçerlidir. Erişilemeyen kataloglar tarama sonucunda belirtilir.
- Tarama son kapanmış mumu kullanır. Bir koşulun karşılanmadığı doğrulanırsa parite elenir. Sonucu belirlemek için gereken mum, zaman dilimi veya gösterge verisi alınamazsa parite **Eksik veri** sekmesinde gerekçesiyle gösterilir. CSV açık sekmedeki satırları ve mevcutsa kaynağı, zaman dilimini ve UTC kapanış zamanını içerir.
- İzleme listesine aktarım mevcut sırayı korur, daha önce eklenen pariteleri atlar ve listenin 25 paritelik sınırını uygular. Takvimde kaynak kesintisinde son alınan etkinlikler varsa uyarıyla birlikte gösterilir. Örnek olaylar yalnızca alarm önizlemesinde kullanılır.
- Chromium'da 1366, 390 ve 320 piksel genişliklerde günlük tarama, çoklu filtre, kayıp mum ve hacim, CSV, seçili paritelerin aktarımı, takvim kesintisi ve sayfa yenilemesinden sonra filtrelerin korunması sabit sağlayıcı yanıtlarıyla doğrulandı. Tarayıcı testi `node tests/chart-performance/run.cjs index.html tests/market-radar/scenario.js tests/market-radar/seed.js` komutuyla çalışır.


### Oturum 14 cihaz eşitleme doğrulaması

- İlk cihazda **Grafik kayıtları → Cihaz eşitleme → Bu cihazda başlat → Kod oluştur** yolunu izleyin. İkinci cihazda kodu **Bağlan** düğmesiyle kullanın. Kod tek kullanımlıktır ve 5 dakika geçerlidir. Bir alana en çok 8 cihaz bağlanabilir.
- Eşitleme, adlı grafik düzenlerini ve çizimlerini, düzenin kullandığı özel gösterge kodunu ve izleme listelerini kapsar. Ana çalışma alanını eşitlemek için bir adla kaydedin. Alarm bağlantısı ayrı yönetilir. Sayfa görünürken yaklaşık 45 saniyede bir ve yerel kayıt değişikliklerinden sonra eşitleme denetlenir.
- Farklı kayıtlardaki değişiklikler birlikte uygulanır. Aynı izleme listesindeki eklemeler ve silmeler birleştirilir. Aynı grafik düzeninin iki cihazda farklı değişen sürümlerinden biri özgün adla, diğeri yerel kopya olarak korunur. Sınırı aşan birleşimde mevcut kayıtlar korunur. Sunucu eski bir sürüme dayanarak yazmayı engeller.
- **Sürüm geçmişi** son 8 sürümü gösterir. Geri yükleme yeni bir sürüm oluşturur. **Bu cihazı ayır** yerel kayıtları korur. Son cihaz ayrıldığında sunucudaki sürüm geçmişi silinir.
- GitHub Pages, Cloudflare’daki bağımsız `pusula-esitleme` Worker’ına bağlanır. Worker kaynağı `cloudflare/workspace-sync.mjs` ve dağıtım ayarı `cloudflare/wrangler.workspace.toml` dosyalarındadır.
- Miniflare testinde davetin bir kez kullanılması, yetkisiz erişim, eşzamanlı yazma, sürüm sınırı ve geri yükleme doğrulandı. Chromium’da 1366, 390 ve 320 piksel genişliklerde çevrimdışı çizim ve liste değişiklikleri, çakışma kopyası, yeniden yükleme ve cihaz ayırma sınandı.

```sh
cd cloudflare
npm test
cd ..
node tests/chart-performance/run.cjs index.html tests/workspace-sync/scenario.js tests/workspace-sync/seed.js
```


### Oturum 15 simülasyon işlemleri doğrulaması

- **İşlemler → Deneme emri**, grafiğin sağ tık menüsü ve görünürse grafikteki **AL / SAT** düğmeleri aynı emir kartını açar. Sağ tıkla seçilen fiyat emir kartına gelir. Mobilde **Pine → İşlemler** bölümünden açılabilir.
- Piyasa emri açık seans ve güncel grafik verisiyle son grafik fiyatından gerçekleşir. Limit, stop giriş, stop ve hedef, emrin verildiği zaman dilimindeki sonraki tam mumlar kapanınca değerlendirilir. Mevcut mumun emir öncesi fiyat aralığı kullanılmaz. Açılış boşluğunda aşılmış seviyeler açılış fiyatından işlenir. Mum içi sıra en yakın uçtan tahmin edilir. Eşit uzaklıkta pozisyonun aleyhindeki uç öne alınır.
- Emir ve pozisyon, oluşturulduğu piyasa kaynağı ve zaman dilimine bağlıdır. Binance serisinde arada eksik mum varsa sonraki dolum bekletilir. Replay ve duraklatılmış akışta simülasyon ilerlemez. Piyasa fiyatı ve sonuçlar emir defteri, teminat ve sözleşme çarpanı içermeyen, adet bazlı bir simülasyondur.
- **İşlemler** paneli bekleyen emirleri, açık pozisyonları, son izlenen fiyatı ve tahmini net kâr veya zararı gösterir. Komisyon her dolumda hesaplanır. Açık net sonuca tahmini kapanış komisyonu da dahildir. **İşlem günlüğü → Simülasyon** emir geçmişini, **Ana Tablo** kapanan pozisyonların net sonucunu gösterir. İptaller kâr ve zarar toplamına girmez. Emir ve pozisyon durumu tarayıcıda saklanır.
- Motor testleri piyasa, limit ve stop girişini, açık mumların atlanmasını, çift temas sırasını, açılış boşluğunu, eksik mumları ve komisyonu doğrular. Chromium senaryosu 1366, 390 ve 320 piksel genişlikte emir kartını, grafik seviyesini, seçili olmayan paritede takip, iptal ve kapanışı, Replay kısıtını ve sayfa yenilemesi sonrasında günlük kaydını sınar.

```sh
node --test tests/*.test.mjs
node tests/chart-performance/run.cjs index.html tests/paper-orders/scenario.js tests/paper-orders/seed.js
```


### Oturum 16 canlı grafik performansı

- CZF, OI, SMA, RSI ve özgün ARSI için açık mumdaki ara güncellemeler birleştirilir. Yeni mum, mum kapanışı, gösterge ayarı veya kaynak verisi değiştiğinde yeni hesap bekleme süresine takılmadan sıraya alınır. Gösterge hesapları hazırlanırken fiyat grafiği güncel mum verisinden çizilir. Sık güncellemelerde birleştirme bekleme sınırı normal gösterge sırası için 550 ms, CZF için 1.200 ms'dir. Gösterge hesaplama süresi buna eklenir.
- 2e792fc sürümüyle karşılaştırma Debian 13 üzerinde Chromium 156.0.8078.79 ile yapıldı. Ortam 3 mantıksal işlemci gösteriyordu ve iki işlemciye eşdeğer bulut kotası vardı. Chromium 2 kat işlemci yavaşlatmasıyla çalıştırıldı. Aynı 1.000 mumluk sabit ağ senaryosunda 22 canlı fiyat güncellemesi uygulandı. Süreler milisaniyedir.

| Genişlik | Canlı çizim p95 | Açık mum güncellemesinde başlatılan gösterge işleri | Zaman dilimi değişince ilk fiyat çizimi |
| --- | ---: | ---: | ---: |
| 1366 px | 80,9 → 17,1 | 21 → 3 | 142,8 → 134,0 |
| 390 px | 103,4 → 10,7 | 16 → 3 | 122,2 → 124,0 |
| 320 px | 26,5 → 20,7 | 15 → 3 | 154,1 → 181,4 |

- Tekerlek, sürükleme ve alt ölçek çizimleri üç görünümde de bu tekrarda 32 ms altında kaldı. İlk yükleme sırasında ölçülen çizim p95 değerleri sırasıyla 127,0, 32,3 ve 51,2 ms idi. Soğuk yükleme çizimi için hedef açık kalır.
- Dört göstergenin son çıktısı ana Pine motoruyla karşılaştırıldı. Grafik zaman dilimi değiştirilirken önceki görüntünün tutulması ve yeni zaman diliminin veri geldikten sonra çizilmesi test edildi.

```sh
git show 2e792fc:index.html > /tmp/pusula-perf-baseline.html
node tests/chart-performance/run.cjs /tmp/pusula-perf-baseline.html
node tests/chart-performance/run.cjs
node --test tests/*.test.mjs
```


### Oturum 17 ilk fiyat çizimi

- Önce piyasa verisi ve fiyat çizimi hazırlanır. Pine göstergeleri sonraki karelerde hesaplanır. İzleme listesindeki rozet alarm ve strateji desteğini betik kodundan okur. Sinyal değerleri çalıştırılan Pine motorundan gelir.
- Chromium 156 ve iki kat işlemci yavaşlatmasıyla 1.000 adet 4 saatlik BTCUSDT mumu ve 80 ms sabit veri gecikmesi üzerinde `a184814` ile karşılaştırıldı. Karşılaştırılan iki sürüm de CZF hesaplarını arka plana taşıyan `a184814` güncellemesini içerir. İlk fiyatın görünme süresi senaryonun başlangıcından ölçülür. İlk çizim ve yükleme p95 sütunları yalnızca çizim çağrılarında geçen süreyi gösterir. Değerler milisaniyedir.

| Genişlik | İlk fiyat görünene kadar | İlk çizim | Tüm göstergeler hazır olana kadar | Zaman dilimi değişince ilk fiyat | Yükleme çizimleri p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1366 px | 1.027,1 → 805,5 | 121,2 → 60,7 | 4.935,2 → 3.712,6 | 144,4 → 133,5 | 121,2 → 147,9 |
| 390 px | 476,1 → 512,2 | 29,5 → 23,8 | 3.309,7 → 2.238,4 | 137,3 → 105,2 | 42,6 → 72,1 |
| 320 px | 405,5 → 436,1 | 29,5 → 16,7 | 3.557,5 → 2.238,3 | 143,3 → 105,9 | 142,0 → 62,7 |

- Bu ölçümde dört göstergenin arka plan çıktısı doğrudan Pine hesaplamasıyla eşleşti. İlk çizim iki mobil genişlikte 32 ms içinde tamamlandı. Mobil genişliklerde senaryo başlangıcından ilk fiyatın görünmesine kadar geçen süre arttı. Yükleme çizimleri için 32 ms p95 hedefi açık kalır.

```sh
git show a184814:index.html > /tmp/pusula-startup-baseline.html
node tests/chart-performance/run.cjs /tmp/pusula-startup-baseline.html
node tests/chart-performance/run.cjs index.html
node tests/chart-performance/run.cjs index.html tests/chart-startup/scenario.js tests/chart-startup/seed.js
node --test tests/*.test.mjs
```


### Oturum 18 zaman ekseni ve mobil açılış

- Alt panel veya fiyat ölçeği değişikliği tarih etiketlerinin yatay alanını değiştirirse eksen yeniden hesaplanır. Yakınlaştırma, kaydırma, yeni mum, zaman dilimi, saat dilimi ve yazı tipi değişikliği de önbelleği geçersiz kılar. Aynı açık mumdaki fiyat güncellemeleri mevcut etiketleri kullanabilir.
- Tarayıcıda aynı mumun fiyatı değiştikten sonra eksenin aynı kaldığı, yakınlaştırma ve saat dilimi değişince yenilendiği, HTML indirme bağlantısının orijinal dosyayı gösterdiği ve yeni zaman dilimi isteğinin ayar kaydından önce başladığı sınandı.
- `29de1b2` ile karşılaştırmada Chromium 156, iki kat işlemci yavaşlatması ve 80 ms sabit veri gecikmesi kullanıldı. 1.000 sentetik 4 saatlik BTCUSDT mumu ile iki karşılaştırma ters sırada çalıştırıldı. Süreler iki çalıştırmanın ortalaması ve milisaniye cinsindendir. Metin ölçümleri 22 canlı fiyat güncellemesi boyunca ana Canvas üzerinde sayıldı.

| Genişlik | İlk fiyat görünene kadar | İlk fiyat çizimi | Zaman dilimi değişince ilk fiyat | Yükleme çizimleri p95 | Canlı güncellemelerde metin ölçümü |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1366 px | 972,0 → 777,0 | 86,5 → 42,1 | 128,0 → 143,4 | 93,0 → 97,1 | 1.848 → 966 |
| 390 px | 335,0 → 405,3 | 14,6 → 24,0 | 140,8 → 114,4 | 37,0 → 72,2 | 506–529 → 242 |
| 320 px | 520,4 → 597,2 | 18,4 → 21,2 | 123,3 → 108,4 | 75,7 → 37,6 | 418 → 220 |

- Dört göstergenin Worker çıktısı her çalıştırmada doğrudan Pine sonucu ile eşleşti. İki mobil genişlikte zaman dilimi geçişi hızlandı. Mobil ilk açılış süresi ortalamada arttı. Yükleme çizimlerinde 32 ms p95 hedefi açık kalır.

```sh
git show 29de1b2:index.html > /tmp/pusula-module18-baseline.html
node tests/chart-performance/run.cjs /tmp/pusula-module18-baseline.html
node tests/chart-performance/run.cjs index.html
node tests/chart-performance/run.cjs index.html tests/chart-startup/scenario.js tests/chart-startup/seed.js
node --test tests/*.test.mjs
```


### Oturum 19 özel Pine hesapları

- Standart Pine betiklerinin grafik çıktısı ve izleme listesindeki AL/SAT değerlendirmesi arka planda çalışır. Betikler tarayıcıdaki mevcut Pine motorunu ve `request.security` veri kaynaklarını kullanır. Kütüphanedeki CZF stratejisi, CZF göstergesinin Worker sırasını kullanır.
- ALFA.STG optimizasyonu, OI Trend, OI + Spot 1R, Spot/Vadeli Akışı ve özel veri eşlemesi kullanan düzenlenmiş OI/ARSI sürümleri kendi hesap yolunu kullanır. Performans ölçümü grafik çizimi üzerinde yapıldı. Worker kullanılamadığında grafik çıktısı doğrudan Pine motorundan gelir.
- Chromium senaryosu 1.000 sentetik 4 saatlik BTCUSDT mumunda yerel bir hesap, günlük `request.security` çağrısı ve emir üreten stratejiyi aynı grafikte açar. Üç betiğin sonuçlarını doğrudan Pine hesaplamasıyla karşılaştırır. 12 canlı güncellemeyi, girdi değişikliğini, zaman dilimi geçişini ve 25 ek gösterge etkinleştirildiğinde mevcut kayıtların korunmasını denetler. Pine editörü senaryosu kayıtlı hatayı ve onarım sonrası ekranda görünen yeni değeri doğrular.
- Aşağıdaki örnekte `5e288ef` ve güncel sürüm Chromium 156’da iki kat işlemci yavaşlatması ve 80 ms sabit mum isteği gecikmesiyle çalıştırıldı. Süreler milisaniyedir. Çizim tepe değerleri ölçülen en uzun Canvas çizim çağrısını gösterir.

| Genişlik | İlk fiyat görünene kadar | Üç betik hazır olana kadar | Açılış çizimi en uzun | Canlı çizim en uzun |
| --- | ---: | ---: | ---: | ---: |
| 1366 px | 966,7 → 744,1 | 1.743,3 → 1.207,9 | 242,3 → 44,1 | 188,4 → 8,2 |
| 390 px | 631,5 → 542,4 | 1.026,5 → 846,8 | 189,7 → 24,7 | 127,6 → 6,3 |
| 320 px | 486,5 → 566,5 | 830,0 → 933,2 | 172,7 → 28,6 | 154,1 → 15,8 |

- 320 px örneğinde ilk fiyat ve tüm betiklerin hazır olması daha uzun sürdü. Üç genişlikte de grafik çizimi sırasında ana iş parçacığındaki Pine çalıştırma sayısı 43’ten sıfıra indi. Dört standart göstergeyi kullanan önceki 1.000 mumluk senaryonun açılış p95 değerleri 1366, 390 ve 320 px için sırasıyla 69,3, 51,4 ve 134,0 ms ölçüldü. Bu senaryoda 32 ms açılış hedefi açık kalır.

```sh
git show 5e288ef:index.html > /tmp/pusula-module19-baseline.html
FALLBACK=1 node tests/chart-performance/run.cjs /tmp/pusula-module19-baseline.html tests/custom-pine-worker/scenario.js tests/custom-pine-worker/seed.js
node tests/chart-performance/run.cjs index.html tests/custom-pine-worker/scenario.js tests/custom-pine-worker/seed.js
ONLY_320=1 FALLBACK=1 node tests/chart-performance/run.cjs index.html tests/custom-pine-worker/scenario.js tests/custom-pine-worker/seed.js
node --test tests/*.test.mjs
```


### Oturum 20 parite geçişi ve bağlantı durumu

- Açılış, canlı yenileme ve parite değişiminde bağlantı durumu canlı veri simgesinden ve veri kaynağı ayarlarından okunur. Kayıtlı mumlar yalnızca eşleşen parite ve zaman diliminde gösterilir. Yeni seçim geldikten sonra eski isteğin yanıtı grafiğe uygulanmaz.
- Parite seçimi veri isteğini ayar kaydından önce başlatır. Tekli grafiğin Canvas öğesi geçiş sırasında yerinde kalır. İlk fiyat zaten çizildiyse güncel veri için ek çizim beklenmez. Kapanış serisi, kullanan bir gösterge etkin olduğunda hazırlanır.
- Binance Spot adresi HTTP hatası veya boş mum listesi döndürdüğünde sonraki adres hemen denenir. Yanıt vermeyi sürdüren bir adres için gecikmeli yedek istek ve iptal mekanizması çalışır. Başarılı yanıttan doğrulanmış mumlar kullanılır.
- `214b7ea` ile karşılaştırma Chromium 156’da iki kat işlemci yavaşlatmasıyla yapıldı. BTCUSDT açılışı kayıtlı 1.000 mum içerir. ETHUSDT ilk Binance Spot adresinde HTTP 403 alır ve yedek adres 65 ms gecikmeli geçerli yanıt verir. Açılış süresi tarayıcı senaryosunun başından veri yükleme işinin tamamlanmasına kadar ölçülür. Parite geçişi ETHUSDT seçimi ile ilk fiyat çizimi arasındaki süredir. Değerler milisaniyedir.

| Genişlik | Kayıtlı açılış | ETHUSDT ilk fiyatı | İlk ve yedek istek arası |
| --- | ---: | ---: | ---: |
| 1366 px | 375,6 → 328,8 | 491,2 → 107,7 | 380,9 → 12,0 |
| 390 px | 232,0 → 202,1 | 481,3 → 105,4 | 380,9 → 14,8 |
| 320 px | 193,6 → 163,3 | 464,2 → 111,0 | 380,9 → 20,7 |

- Standart dört göstergeli senaryoda Worker çıktıları doğrudan hesaplamayla eşleşti. Canlı çizimin p95 değeri üç genişlikte 7,4–16,0 ms aralığındaydı. Yükleme p95 değeri 46,2–162,6 ms aralığındaydı. 32 ms açılış hedefi açık kalır.

```sh
node --test tests/*.test.mjs
node tests/chart-performance/run.cjs index.html tests/market-switch/scenario.js tests/market-switch/seed.js
node tests/chart-performance/run.cjs index.html
```


### Oturum 21 gösterge çizim yükü

- Göstergeli açılışın Chromium profil kaydında uzun kareler, CZF çizim nesneleri ve OI paneli ekranda belirdiğinde yoğunlaştı. Sabit 1.000 mumlu örnekte CZF çıktısı 468 kutu, 255 çizgi ve 230 etiket içeriyordu.
- Çizim motoru panelin dışındaki kutuları kenarlık kalınlığını hesaba katarak atlar. Tamamen panel dışında kalan çizgi ve basamaklı çizgi parçaları atlanır. Alan dolgularının panelle kesişimi çizilmeye devam eder. Aralık hesaplaması ve OI durum satırı, gösterge mumlarını grafik sırasına göre arar.
- 30.001 gösterge mumu, 424 kutu ve dar bir görünüm içeren sentetik sahnede çizilen piksellerin SHA-256 özeti önceki sürümle üç genişlikte eşleşti. Sahne sınırına değen kalın kenarlıklar, alan dolgusu ve aynı grafiğe ait iki gösterge mumu da karşılaştırmaya dahildir.

| Sahne ölçüsü | 395d58c | Güncel sürüm |
| --- | ---: | ---: |
| Kutu metni için Canvas çağrısı | 424 | 4 |
| Kutu ve mum kenarlığı çağrısı | 425 | 5 |
| Mum konumu okuması (ölçek ve çizim) | 80.050 | 182 |

- Sentetik panelin Canvas çağrısı süresi üç Chromium çalıştırmasında 21,3–24,8 ms’den 8,4–17,2 ms’ye indi. Aşağıdaki ayrı 1.000 mumluk CZF, OI, SMA ve RSI ölçümü Chromium 156 ve iki kat işlemci yavaşlatmasıyla alındı. Süreler milisaniyedir.

| Genişlik | İlk fiyat görünene kadar | Tüm göstergeler hazır olana kadar | Yükleme çizimleri p95 | Canlı çizimler p95 |
| --- | ---: | ---: | ---: | ---: |
| 1366 px | 914,0 → 730,0 | 4.005,9 → 2.448,8 | 99,3 → 158,3 | 11,8 → 16,0 |
| 390 px | 323,3 → 441,5 | 2.340,0 → 2.857,8 | 50,4 → 88,0 | 7,4 → 9,4 |
| 320 px | 402,3 → 379,0 | 2.554,5 → 2.424,3 | 24,6 → 55,6 | 9,8 → 5,3 |

- Dört göstergenin Worker çıktısı doğrudan Pine hesaplamasıyla eşleşti. Ters sırada ve sabit saatle tekrarlanan açılış ölçümünde yükleme p95 değerleri 1366, 390 ve 320 px için sırasıyla 161,6 → 69,7, 44,6 → 51,8 ve 39,1 → 42,6 ms oldu. Açılıştaki sonuç genişliğe ve çalıştırmaya göre değişti. 32 ms hedefi açık kaldı. İmleç çarpısı üç ekran genişliğinde çizildi ve ayrılırken Canvas bir kez temizlendi.

```sh
git show 395d58c:index.html > /tmp/pusula-module21-baseline.html
node tests/chart-performance/run.cjs /tmp/pusula-module21-baseline.html
node tests/chart-performance/run.cjs index.html
node tests/chart-performance/run.cjs index.html tests/pine-rendering/scenario.js tests/pine-rendering/seed.js
node --test tests/*.test.mjs
```

### Oturum 22 göstergeli açılış kareleri

- Bir grafik açılırken mumlar ve Pine çizimleri kısa adımlar halinde ayrı bir yüzeye hazırlanır. Tamamlanan görüntü ve grafik ölçekleri aynı karede ekrana aktarılır. Parite veya görünüm değişince kısmi kare iptal edilir. Kayıtlı mumların ilk görüntüsü, sürükleme, tekerlek, Replay ve çoklu grafik çizimleri tek adımda tamamlanır.
- Açılıştaki Pine işçileri sekiz mumluk gruplar işler ve yaklaşık 4 ms çalıştıktan sonra işlemciyi kısa süre bırakır. Worker ile doğrudan Pine hesaplarının dört gösterge çıktısı eşleşti. Aynı piyasa verisi ve ayarlarla tamamlanmış açılış görüntüsü üç genişlikte doğrudan çizimle piksel düzeyinde eşleşti.
- Aşağıdaki ölçüm, Chromium 156’da iki kat işlemci yavaşlatması, 1.000 adet dört saatlik BTCUSDT mumu ve CZF, OI, SMA, RSI ile alındı. Piyasa verisi test senaryosunda taklit edildi. Süreler milisaniyedir.

| Genişlik | Önceki açılış p95 | Güncel açılış p95 | Güncel en uzun adım | İlk fiyat | Dört gösterge hazır |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1366 px | 88,4 | 27,5 | 32,8 | 718,0 → 928,1 | 3.012,6 → 4.528,4 |
| 390 px | 119,3 | 11,9 | 25,3 | 333,7 → 369,3 | 2.617,5 → 2.516,9 |
| 320 px | 39,0 | 8,0 | 9,5 | 428,4 → 403,5 | 2.038,5 → 2.780,1 |

- 32 ms hedefi açılışta ölçülen çizim adımlarının p95 değerine uygulanır. Bu çalıştırmada 1366 px genişlikte 36 adımdan biri 32 ms’yi aştı. Canlı çizim p95 değerleri 11,8–15,4 ms aralığında ölçüldü. İlk fiyat ve dört göstergenin hazırlanması toplam süre olarak ayrı ölçüldü.
- Test saati 5 Aralık 2026 09.00 UTC’ye sabitlendiğinde açılış p95 değerleri 1366, 390 ve 320 px için sırasıyla 10,6, 7,6 ve 7,5 ms oldu. Bu tekrarda en uzun adım 25,2 ms sürdü.
- Kayıtlı mumların ilk görüntüsü kontrol edildikten sonra yapılan son çalıştırmada açılış p95 değerleri sırasıyla 16,6, 10,7 ve 7,2 ms oldu. Kayıtlı pariteye dönüş ve Worker desteği olmadan açılış üç genişlikte de doğrulandı.

```sh
git show 59e0962:index.html > /tmp/pusula-module22-baseline.html
node tests/chart-performance/run.cjs /tmp/pusula-module22-baseline.html
node tests/chart-performance/run.cjs index.html
node tests/chart-performance/run.cjs index.html tests/chart-startup/scenario.js tests/chart-startup/seed.js
node --test tests/*.test.mjs
```

### Oturum 23 araç çubukları, ayarlar ve temalar

- Stüdyo düzeni dört araç çubuğuna ve mobil alt menüye uygulanır. Ayarlardan çubuklardaki araçların görünürlüğü ve aynı gruptaki sırası düzenlenebilir. Sol ve sağ çubuk gizlenebilir. Sağ panelin genişliği ve alt eksen gösterimleri değiştirilebilir. Ayarlar Kaydet ile saklanır, İptal ile geri alınır.
- Temalar sekmesi ekli tasarımın altı koyu ve altı açık paletini, özel renkleri ve karşıtlığı içerir. Önceki paletler ve Klasik görünüm seçilebilir. Veri kaynakları, piyasa tarayıcısı, profil ve işlemler mevcut PusulaChart işlevlerini kullanır.
- Yayın öncesi sürümün Git etiketi `pre-studio-2026-12-06`. Yayın geri alınırsa Stüdyo güncelleme commit’i `git revert` ile tersine çevrilir.
- Stüdyo ayarları için tarayıcı testi `node tests/chart-performance/run.cjs index.html tests/workspace-studio/scenario.js` ile üç genişlikte çalışır.

### Oturum 24 ekli arayüz paketinin uygulanması

- Ekli paketin logo ve başlık grupları, sol çizim ve sağ işlev çubukları, mobil alt menüsü ve ayar gezinmesi ana arayüz oldu. Önceki görünüm seçicisi ve eski palet kartları kaldırıldı. Eski tema kimlikleri yakın yeni paletlere eşlenir.
- Grafik ayarları Sembol, Durum çizgisi, Ölçekler ve çizgiler, Kanvas, İşlem, Alarmlar ve Olaylar olarak açılır. Referans ayrıntı ekranlarındaki düğmeler mevcut uygulama ayarlarına bağlıdır. Örnek piyasa ve işlem verileri pakete alınmadı.
- Grafik hesapları, alarm yürütme ve veri bağlantıları mevcut uygulamadan gelir. Geri dönüş etiketi `pre-reference-shell-2026-12-06` önceki yayını işaretler.

### Oturum 25 ekli çizim çubuğu, sağ çubuk ve renk paleti

- Sol çubuk referanstaki 18 simgeyi ve çizim menülerini kullanır. Referanstaki eşdeğer çizim türleri PusulaChart’ın kendi çizim motoruna bağlıdır. Akıllı analiz, son 50 kapanmış mumdan yatay seviyeler ve Fibonacci çizimi oluşturur.
- Sağ çubuk referanstaki sekiz düğmeden oluşur. Pine, backtest ve günlük üstteki Grafik araçları menüsünden açılır. Mobilde Keşfet menüsü de bu ekranlara erişim sağlar.
- Renk seçilen tüm ayar alanları referanstaki 80 rengi, altı başlangıç özel rengini ve HEX ile özel renk eklemeyi kullanır.

### Oturum 26 izleme listesi kartı

- Referansın liste başlığı, parite ekleme kartı, liste işlemleri, sütun menüsü, Karar Motoru ve panel ayarları sağ araç çubuğundaki İzleme Listeleri düğmesine bağlandı. Kayıtlı listeler ve piyasa verileri mevcut PusulaChart kaynaklarından gelir.
- FR kadranı yayımlanmış fonlama oranlarının seçilen aralıktaki yüzde puan farkını, OI kadranı açık pozisyonun yüzdesel değişimini gösterir. Piyasa gözlemi eksikse değer boş kalır.
- `node tests/chart-performance/run.cjs index.html tests/watchlist-reference/scenario.js` liste seçimi, liste ve bölüm işlemleri, ekleme, sütun seçimi, sağlayıcı OI hesabı, panel genişliği ve kaydı üç ekran genişliğinde dener.
