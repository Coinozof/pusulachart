# PusulaChart Bot kart standardı

- Kapalı kart tek satır: bot adı sol, **Ayarlar** sağ. Ayrı açıklama, başlatma veya sonuç düğmesi kapalı başlıkta görünmez.
- Ayarlar açılınca kart kendi içinde aşağı doğru büyür. Mevcut işlem, ayar, alarm, görünürlük ve sonuç kontrolleri korunur; Açıklama, açılan bölümdeki ikincil düğmelerden biridir.
- Ayarlar kapanınca açıklama da kapanır. Botun çalışma durumu, açık pozisyonları ve kişisel kayıtları bir UI kapatma davranışından etkilenmez.
- Yeni botlar bu tek kart düzeniyle oluşturulur; mobil ve masaüstü görünümü, tema renkleri, dar ekran taşması, klavye erişimi ve eski işlem işlevleri doğrulanır.
- Genel Piyasa Analizi ayrı simgedir; botun strateji kararını değiştirmez. PAY adı kullanılmaz.

### REV-CZF bağımsız sanal bot
Güncel REV-CZF gösterge sürümünün gerçek LO/SH/S ve TP1 olayları; ayrı kasa, ayar, oturum ve işlem kayıtları. CZF MTF motoru değişmez. Kendi Kaydet/Başlat/Durdur, grafik, alarm, Excel, geçmiş, onaylı market kapatma. Kapanış verisi yoksa işlem uydurulmaz; gerçek emir yok.

### Market fiyatından kapatma — tüm bağımsız sanal botlar
Her kartta Seçili Pariteler düğmesinin solunda onaylı market kapatma. Yalnız o botun kendi hesabı/cihazı/oturumu; açık kalan miktarı gerçek güncel USD-M bid/ask, gerçekleşmiş fonlama, özgün komisyon ve kısmi kayıtlarla kapatır. Bekleyen sanal emirleri iptal eder, yeni giriş durur. Veri yoksa kayıtlar açık korunur. Eski kapanmış işlemler ve kurulum silinmez; yeniden başlatma için ayarları gözden geçirip Kaydet gerekir. Yeni bot motoru kendi callback'ini ve kalıcı kapanışını uygular; gerçek emir yok.

### Yeni ve mevcut tüm botlar için zorunlu kabul standardı (27.12.2026)
- Her bot kendi bağımsız motoru, stratejisi, sanal kasası ve işlem kayıtları ile çalışır. Bir botun düğmesi başka botun pozisyonunu veya ayarını değiştirmez; ortak strateji zorunluluğu yoktur.
- Durdurulmuş kartta liste, zaman dilimi, strateji, kaldıraç, kasa/kullanılabilir bakiye, işlem limitleri ve uygulanabilir stop/TP seçenekleri düzenlenebilir. Desteklenmeyen işlev sahte olarak etkinleştirilmez.
- KAYDET (canlı yeşil), BOTU BAŞLAT (açık yeşil), BOTU DURDUR (açık kırmızı); durdurma sonrası yeniden KAYDET zorunlu. Kaydetmeden başlatma: ÖNCE AYARLARI DÜZENLEYEREK KAYDETE BASINIZ.
- Özet kartında Seçili Pariteler'in solunda Tüm Açık İşlemleri Market Fiyatından Kapat; onay, gerçek taze kotasyon, kendi sanal işlemlerinin kalıcı muhasebesi, geçmiş korunması ve otomatik durdurma zorunlu.
- Her botun başlangıç/bitiş tarihli geçmiş testi, gerçek kaynaklı ilerleme (parite, zaman dilimi, yüzde), iptal, sonuç ve Excel; ayrıca kendi işlem geçmişi, grafikte göster ve alarm bağlantısı vardır. Test, ileri sanal oturumdan ayrıdır.
- Geçmiş dokuz sütun: Bot, Parite, Zaman, Yön, Giriş, TP, Çıkış, Kasa Bakiyesi, NET K/Z. Kasa, tam kapanıştan sonraki gerçekleşmiş bakiyedir; açık kâr/zarar ve bloke teminat düşümü dahil değildir. Açık veya doğrulanamayan işlemlerde —, indirmede boş hücre kullanılır. Botun altında yalnız kayıtlı borsa adı; Parite, Zaman ve Yön iki satır boyunca tek hücre. Giriş/çıkış üstte TSİ gün.ay-saat, altta gerçek fiyat; TP üstte son gerçekleşme saati (birden çoksa adet), altta gerçekleşen toplam net tutar ve kapanan payların maliyetine göre yüzde. NET K/Z mevcut Son:/Stop: ve Topl: satırları, yüzde/tutar, yeşil kâr/kırmızı zarar mantığıyla korunur. Normal ad/parite aynen gösterilir; ancak çok uzun ad veya parite tabloya sığmıyorsa özet kısalır, tam değer ayrıntı ve Excel’de kalır. Dar ekranda yalnız tablo kayar. Açılan ayrıntı ve Excel tüm orijinal adları, tarih/yıl, kaynak, tutar, maliyet ve gerçekleşme bilgilerini korur; kayıtlı olmayan fiyat, TP ya da kâr uydurulmaz.
- Yeni bot hazır sayılmadan önce telefon ve masaüstünde bütün düğmeler kendi motoruna bağlı olarak sınanır. Sahte işlem, otomatik gerçek emir, sessiz kayıt silme yoktur.

- Ana üst kart panelinin geometrisi ve görünümü korunur; yalnız açılan dört sütunlu ayar bölümündeki gereksiz dikey boşluklar sıklaştırılır, okunabilirlik ve tarih/işlem kontrolleri korunur.

- Gerçek kayıtlı giriş fiyatı mum üzerinde sola bakan üçgenle, kaydedilmiş işlem tutarı mumun altında gösterilir. Teminat bilinmiyorsa gerçek pozisyon nominali ayrı belirtilir; eksik tutar uydurulmaz. Geçmiş test ve ileri sanal işlem kayıtları ayrı tutulur; mum etiketi REV/BT/PAPER öneki taşımaz.
- Her gerçekleşen çıkışta gerçek fiyat işareti, üstte kapatılan orijinal pozisyon yüzdesi ve altında gerçekleşen net K/Z gösterilir. Tutar tam dolar ve bitişik $; artı yeşil, eksi kırmızı, eksik veri uydurulmaz.
- Gerçek giriş mumunda LONG/SHORT tam yazılır, diğer etiketler kısa kalır; NU/GU neden etiketi gerçek girişin yanında çakışmadan dizilir. Bekleyen aday giriş sayılmaz.

- Tüm botlarda işlem fiyatı işareti yalnız içi dolu parlak turuncu sola bakan üçgendir (giriş, çıkış, TP). LONG mum altında, SHORT mum üstünde tam etiketten hemen sonra parantez içinde esas işlem büyüklüğü (ör. (1.000$)); fiyat yazısı ve gereksiz yüzdeler yoktur. Aynı mumda kapanıp ters işlem açılıyorsa yeni tutar altında çizgi, kapanan orijinal pay yüzdesi (önce TP75 varsa %25) ve gerçekleşen net K/Z; artı yeşil, eksi kırmızı. TP etiketleri mevcut düzende ayrı kalır. Hiçbir etiket bir diğerini örtmez; yönüne göre dikeyde aralıklı dizilir.
