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
