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
