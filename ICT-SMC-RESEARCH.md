# ICT / ICT Rejim: bağımsız SMC ek onayları

Mevcut kurallar ve varsayılanlar değişmez. Radar ve grafik Ayarlar kartında dört kapalı, bağımsız deneysel seçenek bulunur. Ayar değişikliği yalnız yeni başlatılan Test Et oturumuna uygulanır. Gerçek emir gönderilmez; yeni veri kaynağı yok.

- Likidite kümeleri: onaylanmış aynı tür pivotlar, önceki ATR'nin %15'i aralığında (tüm küme genişliği), en az iki üye; dış kenar geçilmeden küme süpürülmüş sayılmaz. Küme geçilince üyeleri tüketilir.
- BOS / CHoCH: önceki mum kapanışından bilinen son teyitli pivot, kapanışla kırılırsa yön belirlenir. İlk/aynı yön BOS, ters yön CHoCH. Yeni kurulum için sweep sonrası aynı yönlü teyit gerekir. Skor: BOS 1, CHoCH 2 (olasılık veya kanıtlı kârlılık değil).
- Seans: Tokyo 09–13, Londra 07–10, New York 08–11 yerel saat. Tamamlanan ve eksiksiz baz mumlardan tepe/dip; bir sonraki sinyal mumunda kullanılabilir. IANA saat dilimleriyle yaz saati; 24/7 kripto için deneysel referans pencereleri, borsa açılış saati iddiası değil.
- FVG/OB kalitesi: FVG genişliği ≥ 0,15 önceki ATR; MSS gövdesi ≥ 1 önceki ATR; oluşum mumu hacmi ≥ 1,2× önceki 20 kapalı sinyal mumunun ortalaması. En az 2/3, OB için ayrıca bölge mumlarının ortalama hacmi ≥ 0,8×. Hacim, gerçek alış/satış hacim farkı değildir. Sonraki kapalı mumlarla doluluk ve ilk temas izlenir; çakışan ardışık FVG kapsamı bilgi olarak saklanır, boşlukları yapay olarak birleştirmez.

Referans: https://github.com/joshyattridge/smart-money-concepts (MIT), uygulama bağımsız ve nedensel, Python paketinin geçmişe yazan çıktıları kullanılmadı. 2/4/6 saatlik geçmiş Binance USD-M verilerinde komisyon, kayma ve fonlama ile ön test; optimizasyon yapılmadı. Sonuçlar kârlılık garantisi değildir. Varsayılanları değiştirmek için ayrı karşılaştırma ve onay gerekir.

## HTF Suite kavramsal ilaveleri (JustExecution)

Kaynak: https://github.com/JustExecution/HTF_indicator (GPL-3.0). Kaynağın Pine kodu ve görsel uygulaması kopyalanmamıştır; aşağıdaki yaygın ICT kavramları bağımsız uygulanmıştır.

- C2–C4: HTF1 tamamlanmış mum önceki mumun bir tarafını süpürür ve aralığına döner. Çift taraf süpürmesi belirsizdir, sinyal kabul edilmez. Model C3/C4 boyunca, ilgili ekstrem korunurken geçerli; sonraki kapanmış sinyal mumuyla ihlal olursa iptal.
- Çift HTF yönü: 1 saat ve altı → 4 saat, 2 saat → 12 saat, 4/6 saat → günlük HTF1. HTF2, 1 saat altında günlük, aksi halde haftalık (UTC Pazartesi). İki tamamlanmış HTF mum gövdesinin yön uyumu bağımsız filtre.
- CISD: sweep öncesi/üzerindeki ardışık karşıt mum dizisinin ilk açılışını izleyen kapanışla aşılması; geçmiş mumlara sinyal yazılmaz.
- SMT: Altcoin/BTC, BTC/ETH; aynı zaman dilimi ve tam eşleşen 20 önceki mum. Yalnız bir paritenin yeni dip/tepe yapması yön işareti; çift taraf belirsizliği ve eksik karşılaştırma verisi kabul edilmez. Seçilirse BTC/ETH karşılaştırması tarama başına bir kez alınır ve varsa zaten alınan veri kullanılır.
- Önceki tamamlanmış ay ve HTF1 likidite seviyeleri; HTF1 denge çizgisinin altında long, üstünde short tercih edilir. HTF açılışı ve denge değeri seçimli işlem kaydında saklanır. İlk uygun FVG davranışı mevcut motorun içinde korunur. Görsel projeksiyonlar ve TDO yalnız gösterge işlevi; ayrı zorunlu işlem kuralına dönüştürülmedi.

Beş kontrol varsayılan kapalı; bağımsızdır. 26 yerel test geçti; 2/4/6 saat prefix testleri gelecekteki mumlar eklenince önceki olaylara/işlemlere değişiklik olmadığını doğruladı. 20 gerçek USD-M paritede ortak 1000 USDT, 1x, %1 risk, taraf başına %0,05 komisyon + %0,02 kayma, eldeki tarihsel fonlama. 2h C2–C4 2023–24 +%0,88 (30 işlem), Kasım 2025–Kasım 2026 +%9,81 (11); 2h SMT +%2,74 (44) / +%4,73 (23). 2h HTF denge +%1,28 (26) / +%6,70 (14). Örnek sayısı düşük; hiçbir seçenek otomatik etkinleştirilmedi. İlk dönem fonlama kapsamı kısmi. Araştırmada tüm HTF onaylarının birlikte zorunlu olması ilk dönemde sıfır işlem yarattı; kârlılık kanıtı değildir.

## ICT Library MQ5 araştırma ilaveleri

Kaynak: https://github.com/xxvw/ICT_Library_MQ5/blob/main/docs/ICT_RULES.md ve https://github.com/xxvw/ICT_Library_MQ5/blob/main/docs/DATA_CONTRACT.md (MIT). MQL5/MT5 çalışma zamanını veya emir gönderen örneği taşımıyoruz. Binance USD-M UTC kapanmış mumlar ile bağımsız uygulama.

- İsteğe bağlı 5 mumluk swing teyidi (iki tarafta), ayrıca displacement: aday gövde, önceki 20 kapanmış gövde ortalamasının en az 1,5 katı ve mum aralığının en az %60'ı. Ayrı sıkı MSS seçeneği, önceden onaylı karşıt HH/HL veya LH/LL yapısını da gerektirir.
- Power of Three: UTC 00–08 tam birikim aralığı; aralık tamamlandıktan sonra tek taraflı süpürme ve aralık içi kapanış; sonraki güçlü yönsel kapanış karşı tarafa taşınca dağılım. Çift süpürme/ters kırılım/son süre geçersizliği açıkça kaydedilir. 6 saat gibi kaba mumlarda birikim sınırını kesen mum tek başına manipülasyon kanıtı değildir.
- IFVG/BPR giriş bölgesi: önceki model seçimi korunur; ayrıca tersine dönen FVG veya zıt FVG kesişiminden limit bölgesi seçilebilir. İlk kapanış inversiyonu, 50 mum aralıkla BPR, sadece taze/test edilmiş aktif bölgelerden seçim.
- Bölge yaşam döngüsü: FRESH, TESTED, MITIGATED, BROKEN; 200 mum ömrü, kaynak/teyit/güncelleme zamanları ve değişmeyen bağımsız bölge kimlikleri. Aktiflik ayrı; son 200 kayıt JSON içeriğinde, en son sınırlı sayıda tabloya yansır.
- Teyitli swing SMT: ana paritenin teyitli birbirini izleyen aynı tür swingleri, BTC/ETH karşılaştırmasının aynı zaman ve ±1 mum ekstremi ile karşılaştırılır. Eksik eşleşme kesin sinyal üretmez; rolling SMT'den bağımsız seçenek.
- UTC günlük/haftalık gerçek açıklıklar: arada eksik mum olmayan önceki kapanış ile yeni açılışın en az %0,01 fiyat farkı. Yeni baz mumun kapanışında tanınır ve sonraki kapalı mumlarla doldurma kaydı tutulur. Bu eşik broker tick/pip sayısı veya Forex NDOG/NWOG iddiası değildir; crypto 24/7 piyasasında uydurma hafta sonu boşluğu oluşturulmaz.
- JSON: UTC kaynak, teyit ve güncelleme zamanları, kaynak ilişkileri, mevcut snapshot ve veri hataları. Beklemede/eksik/hata/eski veri durumlarını ayırır; MT5 kaynak şemasıyla birebir uyumluluk iddia edilmez. Kayıt yalnız kullanıcı JSON düğmesine dokununca cihazdan indirilir.
- Zaman dilimine göre gerçek spread, broker yerel saatleri ve MQL5 forex güç/VIX modülleri Binance OHLC'den doğrulanamadığından kopyalanmadı. Bütün yeni seçenekler bağımsız, varsayılan kapalı. Kayıtlar ve mevcut canlı botlar değiştirilmez. Pivotsuz gelecek bilgisi kullanılmaz.

MQ5 karşılaştırması: 36 yerel motor testi, 2/4/6h prefix/önceki HTF moduyla birebir sonuç kontrolü. 20 gerçek USD-M parite, aynı 1000 USDT ortak kasa ve masraflar; ilk dönem fonlama kapsamı kısmi. 2h teyitli swing SMT 2023–24 +%3,24 (27 işlem) / Kasım 2025–Kasım 2026 +%15,99 (8 işlem); düşüş %5,69 / %1,48. 2h displacement +%1,14 / +%14,53; 4h displacement +%16,73 / +%5,72. Sıkı MSS birleşik 2/4/6h +%12,55 / +%7,65 (69/39 işlem; düşüş %8,08/%6,32). PO3 birleşik -%5,19 / -%0,21; 6h PO3 sıfır işlem. IFVG birleşik +%2,35 / +%3,21; BPR birleşik +%1,89 / +%5,21; bunlar düşük getirili ve özellikle eski dönemde yüksek düşüşlü. Kârlılık kanıtı değildir, 5 mum pivot seçeneği için ayrı optimizasyon yapılmadı. Mevcut canlı varsayılan korunur.
