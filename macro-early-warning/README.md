# Makro Erken Uyarı — Piyasa Yapay Zekâsı (araştırma)

**Bağımsız, gözlem/araştırma modu.** Hiçbir botun giriş, çıkış, kaldıraç,
kasa, ayar, alarm veya emir yoluna bağlanmaz. Model bir dil modeli değildir;
sabit ve açıklanabilir puanlama ile gerçek veri analizi yapar. Sonraki aşamada
bir dil modeli yalnız kaynaklı açıklama yazabilir; puanı uydurmamalıdır.

## Veri ve hesap
- FRED (Fed bilançosu, TGA, RRP, ABD M2, ECB ve BoJ bilançoları, dolar endeksi,
  reel faiz, VIX, kredi spreadi, Nasdaq, işsizlik, TÜFE ve sanayi üretimi).
- DefiLlama USD'ye endeksli dolaşımdaki stablecoin arzı; net kripto girişi değildir.
- Coinbase BTC/USD (FRED), **yalnız** ileri dönem sonuçlarının ölçümü için.
- Fed net likidite vekili = WALCL − WTREGEN − RRPONTSYD×1000 (milyon USD);
  küresel para arzı veya tamamen yatırım yapılabilir likidite değildir.
- 5 sabit ağırlık: likidite 35, finansal koşullar 25, risk iştahı 15,
  kripto likidite vekili 15, ekonomik faaliyet 10. 7/30/90 gün görünümü;
  düşük frekanslı göstergelerde minimum 14/30 günlük değişim. ±20 eşik;
  −100…+100 puan olasılık değildir. Eksik veri ağırlığı ve kaynak zamanı açıkça
  gösterilir, kapsam %70'in altındaysa veya temel gruplar eksikse skor yok.
- ECB/BoJ yerel para birimi bilanço değişimi; USD'ye çevrilmez/toplanmaz.
- Çin, ETF, PMI, haber ve faiz beklentisi sürprizleri henüz doğrulanmış veri
  bağlantısı olmadığı için skora eklenmez. Mevcut Piyasa Nabzı kaynakları korunur.
- Ham üçüncü taraf verileri depoya yazılmaz; yalnız türetilmiş ölçümler, tarih ve
  test sonuçları yayın adayı snapshot'a girer.

## Dürüst geçmiş doğrulaması
2021–22 ve 2023 sonrası ayrı, sabit eşiklerle çakışmayan 7/30/90 günlük
BTC forward getiri pencereleri. BTC fiyatı model girdisi değildir. Her seri
için muhafazakâr takvim günü yayın gecikmesi kullanılır; son revizyonlu FRED
ve DefiLlama geçmişi gerçek ALFRED point-in-time arşivi değildir. Tarihi sonuç
keşifseldir, işletilebilir strateji kârlılığı veya doğrulanmış ileri tahmin
kabiliyeti sayılmaz. Nötrler, eksikler, yön uyumu ve aynı pencerede her zaman
yükseliş kıyası ayrı gösterilir. Daha eski/sınırlı örneklerde kesin hüküm verilmez.
Gerçek zamanlı, değiştirilemez günlük snapshot geçmişi ile ayrıca test edilmelidir.

## Çalıştırma
Python 3.10+, curl. `python macro-early-warning/collect.py` iki FRED CSV/ZIP
isteği ve DefiLlama isteğini yapar. Ağ kesilirse yetersiz puan yayınlanmaz;
eski snapshot 72 saatten sonra UI'da skor vermez. Kurulum/yayın öncesi
`python -m unittest discover -s macro-early-warning -p 'test_*.py'` ve
`node --test tests/macro-early-warning.test.mjs`.
Snapshot yayın adayına konur; otomatik günlük snapshot dağıtımı ayrı plan ve
yayın doğrulaması gerektirir. Gözlem paneli otomatik işlem açamaz.

Kaynaklar:
- https://fred.stlouisfed.org/
- https://defillama.com/stablecoins
- https://www.imf.org/en/Publications/WP/Issues/2023/08/04/The-Crypto-Cycle-and-US-Monetary-Policy-534834

## Aşama 2: gerçek vintage ve küresel kredi takibi
- ALFRED public graph CSV/ZIP: her sütunda istenen vintage tarihi kesinlikle doğrulanır; yanlışlıkla bugünkü veri gelirse reddedilir. `vintage.py` önceki güne ait arşivleri, 90 günlük çakışmayan pencerelerde test eder. `vintage_batch.py` 30/7 gün için toplu geçmiş arşivleri ve önceden alınan vintage'ları tekrar kullanır. Sabit aynı makro skor; DefiLlama geçmiş revizyonu ve erişilemeyen ICE spread arşivi hariç. BTC sonuçları yalnız hedef. Dönem bazında sürekli yukarı varsayımıyla aynı sinyaller karşılaştırılır. 2023–26 90 günlük vintage testinde %80 yön uyumu sadece 5 risk-on sinyali boyunca; aynı pencerelerde sürekli yukarı varsayımı da %80. Tahmin üstünlüğü kanıtlanmadı.
- BIS Global Liquidity Indicators: ABD dışındaki banka dışı borçlulara dolar cinsi kredi stoku ve yıllık değişim (çeyreklik, gecikmeli) + BIS Central Bank Total Assets: Çin'in yerel para birimi, kırılmalara göre düzeltilmiş aylık bilanço seviyesi ve yıllık değişimi. Kaynak: BIS Data Portal, https://data.bis.org/topics/GLI ve https://data.bis.org/topics/CBTA. Bunlar *makro arka plan*, kripto net para girişi değil; skora eklenmedi.
- BLS resmî yayın takviminde işsizlik/istihdam, CPI, PPI, JOLTS ve istihdam maliyeti; New York saati UTC/TSİ'ye çevrilir. Fed takvimi kaynak bağlantısı. Konsensüs verisi doğrulanmadan haber sürprizi puanı üretilmez.
- Spot BTC ETF günlük net akımları için doğrudan Farside erişimi 403; iShares kişisel kullanım kısıtlı ham dosyasını platforma yeniden dağıtmıyoruz. Lisanslı/izinli kaynak bağlantısı tamamlanana kadar skor dışı. BIS ham arşivleri de repoya konmaz, kaynaklı türetilmiş değerler kullanılır.
- `refresh.py --output-dir <dizin> --archive-dir <dizin> --cache <dizin>` veri güncellemesi ve değiştirilemez tarih/hash bazlı araştırma kopyası üretir, otomatik gerçek emir veya bot ayarı değişikliği yapmaz. Yayın sonrası günlük güncelleme işleyişi ayrıca bağlanır; eski kaynaklar taze gösterilmez.

### 30 günlük gerçek vintage doğrulaması (72 çakışmayan pencere)
- 2021–22: 24 pencerenin 9'unda yönlü uyarı; 6/9 (%66,7) doğru, aynı günlerde sürekli yükseliş 3/9 (%33,3).
- 2023–26: 48 pencerenin 16'sında yönlü uyarı; 6/16 (%37,5) doğru, aynı günlerde sürekli yükseliş 9/16 (%56,2).
- Modern dönemde risk-on sonrası ortalama BTC getirisi −%1,54, risk-off sonrası +%5,94. Dolayısıyla makro skoru tek başına yön tahmini veya bot veto filtresi yapmaya karşı somut kanıt var. Yeni özellikler önceden belirlenmiş ayrı testlerle ölçülmeli; bu dönemlere eşik uydurulmamalı.

### Aşama 3: kurumsal vadeli pozisyonlar (CFTC)
Resmî [CFTC TFF Futures Only](https://publicreporting.cftc.gov/Commitments-of-Traders/TFF-Futures-Only/gpe5-46if/about_data) açık veri API'si (CME standart BTC 133741; 5 BTC/kontrat). Varlık yöneticileri ve kaldıraçlı fon net long−short kontratları, açık pozisyona oranı ve yaklaşık dört haftalık yüzde-puan değişimi. İki temel risk: pozisyonlar hedge/arbitraj ve vade geçişi içerebilir; haftalık rapor gecikmelidir. Spot ETF akımı, gerçek nakit akımı veya yön tahmini değildir, skor dışıdır. Eski/yanlış kontrat veya bozuk veri reddedilir; günlük arşive dahil edilir. Tarihsel model testi, gerçek yayın gecikmeleri ve istisnai rapor kesintileri doğrulanmadan yapılmaz.

### 7 günlük örneklenmiş gerçek vintage testi
30 günlük deneyle aynı 72 sabit arşiv tarihini tekrar kullanıp 7 gün sonraki BTC getirisini ölçer. Her haftayı kapsamaz; aralıklar çakışmaz. 2021–22 yönlü 10/24, doğru 5/10 (%50), aynı pencerelerde sürekli yükseliş %60. 2023–26 yönlü 16/48, doğru 10/16 (%62,5), aynı pencerelerde sürekli yükseliş 9/16 (%56,2). Bir tek ilave doğru uyarı, güvenilir tahmin üstünlüğü kanıtı değildir. `vintage_cached_horizons.py` var olan kayıtları kullanır, yeni API isteği veya model ayarı yapmaz.

### Aşama 4: gerçekleşen ABD sınır ötesi sermaye akımları
[Treasury TIC resmî aylık açıklaması](https://home.treasury.gov/data/treasury-international-capital-tic-system/tic-press-releases-by-topic/), yayın tarihi ve gözlem ayı birlikte doğrulanır. Toplam net TIC, özel ve resmî yabancı kesim, düzeltilmiş uzun vadeli akım milyar USD ve işaretli gösterilir. Ekim 2026 verisi 15 Aralık'ta açıklanmış: toplam +19,1; yabancı özel +38,6; yabancı resmî −19,5; düzeltilmiş uzun vadeli −13,7 milyar USD. Gerçek sınır ötesi akımdır fakat ABD'ye yönelik olup küresel veya kripto net akımı değildir; her ay gecikmeli yayınlanır. Eski/uyumsuz kaynak reddedilir, makro puan değişmez.

### Aşama 5: açıklama öncesi enflasyon tahmini
[Federal Reserve Bank of Cleveland — Inflation Nowcasting](https://www.clevelandfed.org/indicators-and-data/inflation-nowcasting) resmî tablo: aylık/yıllık CPI, çekirdek CPI, PCE ve çekirdek PCE. Ay ile model güncelleme tarihi doğrulanır; boş hücre, yayımlanmış gerçek veri veya sıfır yerine null kalır. 24 Aralık 2026 tarihli Aralık modeli aylık CPI %0,02, çekirdek CPI %0,24, PCE %0,15, çekirdek PCE %0,28. Bu model tahmini olup piyasa konsensüsü ve açıklanmış veri değildir; kaynak, güncelleme tarihi ve kapsam ayrı gösterilir. İleriye dönük değiştirilemez arşivle son resmi açıklama karşılaştırılabilir; henüz skora eklenmez.

### Aşama 6 (araştırma): enflasyon ön tahmininin geçmiş hata ölçümü
Cleveland Fed'in kendi [geçmiş grafik arşivi](https://www.clevelandfed.org/-/media/files/webcharts/inflationnowcasting/nowcast_month.json?sc_lang=en) 2013 Temmuz–2026 Aralık için 162 aylık grafik içeriyor. `nowcast_history.py <ham-json> <özet-json>` açıklamadan en az 1 ve 7 takvim günü önceki son tahmini, grafikteki yayımlanan gerçek veri noktasıyla eşler. Açıklama gününün tahmini kullanılmaz; Ekim 2025 veri boşluğu nedeniyle hariç tutulur. Ham veri depoya konmaz; kaynak SHA-256 ve türetilmiş özet saklanır. Gerçek noktaların ilk vintage olduğu ayrıca doğrulanmadığından çalışma araştırma niteliğindedir.
- 2023–26, 46 aylık CPI verisi: açıklama öncesi son tahminin ortalama mutlak hatası 0,095 yüzde puan; 7 gün öncesinde 0,094. Son yayınlanan enflasyonu tekrar varsayma kıyası yaklaşık 0,221. Son tahminin tarihsel mutlak hata %90 yüzdelik değeri 0,241 yüzde puan.
- 2021–22, 24 aylık CPI: son tahmin hatası 0,224; %90 yüzdelik 0,450 yüzde puan. Yüksek enflasyonda model belirgin zayıflıyor.
- Çekirdek CPI 2021–22 son tahmin hatası 0,207; son açıklamayı tekrar varsayma hatası 0,184. Her dönemde üstünlük yok.
- Model tahmini piyasanın fiyatladığı beklenti değil; geçmiş hata yüzdelikleri geleceğe yönelik kalibre güven aralığı veya BTC yön sinyali değildir. Skora, botlara ve emir yollarına bağlantı yok.
