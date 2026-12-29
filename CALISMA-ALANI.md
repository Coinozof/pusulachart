# PusulaChart ortak çalışma alanı

Bu depo bütün PusulaChart projesinin geliştirme kaynağıdır: web ve telefon arayüzleri, Cloudflare Worker'ları, hesap servisi, bildirim hizmeti, testler ve dağıtım belgeleri. Telefon için ayrı bir proje veya ikinci veri kopyası açmayın. Canlı site `main` dalından yayımlanır; geliştirme dalı canlı siteyi kendiliğinden değiştirmez.

## Kod, hesap verisi ve cihaz farkları

- **GitHub:** Yalnızca kod, dağıtım ayarları, belgeler, test araçları ve sahte test verisi. Bu depo herkese açık. Gerçek hesap yedeklerini, parolaları, oturumları, alarmları ve API anahtarlarını depoya yazmayın.
- **Cloudflare:** Oturum doğrulamasından sonra her hesaba ait çalışma alanı, revizyonlar ve rapor arşivi ayrı tutulur. İki cihazın çakışan düzenlemeleri reddedilir veya üç yönlü birleştirilir. Aynı kaydın anlamı belirsiz iki sürümünden biri sessizce seçilmez.
- **Cihaz:** Açık panel, ekran boyu ve fiziksel giriş yöntemi bağımsızdır. Masaüstünde panel açıldığında telefonda gezinme zorla değişmez. Tarayıcı bildirim izinleri, cihaz abonelikleri ve harici servis bağlantıları eşitlenmez. Webhook adresleri ve cihaz anahtarları çalışma alanı kopyasına girmez.
- **Canlı fiyatlar:** Aynı fiyat servislerinden okunur, hesap verisi olarak kopyalanmaz. `pusula-veri` bu değişiklikten ayrı bir Worker'dır. Sinyalin/pozisyonun bir hesabın kayıtlarıyla eşitlenmesi, bir cihazda çalışmakta olan yürütücünün başka cihaza devredilmesi anlamına gelmez.

## Ekran sözleşmesi

| Ekran | Ortak veri ve davranış | Sınır |
| --- | --- | --- |
| Grafik, çizimler, yerleşimler | Parite, zaman dilimi, görünüm, çizim kayıtları, düzen ve şablonlar | Etkin çizim veya form işlemini kesmemek için riskli görünüm değişikliği bekletilir. |
| Takip listeleri | Liste kayıtları, seçili liste, bölüm/sütun ayarları, sıralama ve pariteler | Farklı listelerdeki değişiklikler birleşir; aynı listenin çakışan parite sırası seçime bırakılır. |
| Göstergeler ve Pine | Kaydedilmiş betikler, gösterge şablonları ve ayarlar | Açık editörde henüz kaydedilmemiş metin karşı tarafa gönderilmez. |
| Radar ve alarmlar | Radar kuralları ve kişisel alarm kayıtları, masaüstü bot özetleri | Telefon, bulut alanındaki bir taramayı düzenleyebilir; aynı botu arka planda ikinci kez çalıştırmaz. Mevcut masaüstü yürütücüsü kapatıldığında otomatik devralma yoktur. |
| İşlem günlüğü ve strateji raporları | Günlük kayıtları ve aynı hesapla açılabilen rapor arşivi | Arşiv ayrı kotaya tabidir (hesap başına 60 rapor, rapor başına 384 KiB sıkıştırılmış). Aşan rapor yerelde ve indirilebilir olarak kalır. |
| Takvim, haber ve tekrar oynatma | Saklanan filtreler, tercihler ve tekrar oynatma kaydı | Dış kaynaklar ve önbellekler ortak dosya arşivi değildir. |
| Profil ve güvenlik | Kullanıcı, avatar, oturum listesi, iptal, bulut alanı | Ayrı hesaplar birbirinin veri veya arşivine erişmez. Eski yerel kayıtlar otomatik silinmez. |

**Eşitleme modeli:** İki cihaz aynı sayfayı açık tutabilir. Ön plandaki istemci yaklaşık 8 saniyede bir revizyon sorar. Güvenli veri güncellemeleri (ör. takip listesi, çizim, günlük veya radar kuralı) açık ekranı yenilemeden uygulanabilir. Diğer değişiklikler güvenli bir anda yüklenir veya **Şimdi eşitle** ile uygulanır. Bu, sürekli açık bir yayın bağlantısı veya pencerenin fiziksel bir aynası değildir. Çakışma ve bağlantı kaybı kullanıcıya gösterilir. **Bulutla eşitle (bir kez)** seçeneği cihazda hesap bazında kalır; yeniden girişte otomatik bağlanır. Bu modda ayrı alan değişiklikleri birleştirilir, aynı alan çakışmasında bulut sürümü kullanılır ve farklı yerel değer cihazda kurtarma kopyası olarak korunur. Normal REV-CZF sanal botunun cihaz durumu iki tarafta görünür; diğer cihazda ikinci yürütücü otomatik başlatılmaz.

## İlk geçiş ve yayın

1. Güncel masaüstü tarayıcısında aynı bulut hesabıyla giriş yapın. **Profil → Bulut çalışma alanı → Bu cihazdan ilk kopyayı oluştur**; mevcut bulut alanına yanlışlıkla üzerine yazmaz. Eski arşiv raporları için **İşlem Günlüğü → Rapor arşivi → Yerel arşivi buluta kopyala** ayrı bir işlemdir.
   Bulut alanı önceden oluşturulduysa ve eski simülasyon işlemleri yalnızca bilgisayardaysa, **Profil → Bulut çalışma alanı → Yerel Test Et kayıtlarını buluta ekle** işlemini kayıtların bulunduğu bilgisayar tarayıcısından çalıştırın. Aynı işlem kimliğini ikinci kez eklemez veya bulut kaydının üzerine yazmaz. Başka ekranlardaki eşitleme çakışmaları açık kalsa da bu düğme yalnızca eksik Test Et işlemlerini ekleyebilir. Masaüstündeki yeni işlemler ve başka bir cihazın değiştirmediği işlem güncellemeleri de çakışan ekranlardan bağımsız gönderilir; hiçbir satır otomatik silinmez. Telefonun **İşlem Günlüğü → Test Et → Tarama** filtresinde ilgili botu seçin. Telefon, masaüstünde takip edilen bulut Test Et kayıtlarını salt okunur gösterir; açık bir grafik düzenlemesi beklese bile bu liste ayrı yenilenir. Bu işlem bir botu başlatmaz ve rapor arşivinden ayrıdır.
2. Telefonu aynı hesapla açıp önce iki yönlü değişiklik, sonra eşzamanlı yazma ve oturum iptalini sınayın. Mobil Safari'de ve ana ekrana eklenmiş sürümde bildirim izinlerini ayrıca kontrol edin.
   Tek çalışma alanı aktarım sınırı, UTF-8 JSON isteğinin tamamı için 4 MiB. Tarayıcının ilgili sekmede yeterli alanı olup olmadığı ilk kayıttan önce kontrol edilir. Büyük sürümler sunucuda parçalı ve tek işlemde saklanır; eski sürümler olduğu gibi okunur. İstek sınıra takılırsa uygulama kayıt kesmez veya yerel verileri silmez.
3. Üretimden önce önce `pusula-hesap` Worker'ını doğrulayın, sonra siteyi yayımlayın. [Hesap dağıtımı](cloudflare/HESAP-DAGITIM.md). Mevcut fiyat ve bildirim Worker'larını bu değişiklik için yeniden dağıtmayın.
4. Her yeni ekranda neyin ortak, cihazlık veya geçici olduğunu açıkça kaydedin. Ortak kayıt için iki oturumlu test; gerçek zamanlı dış işlem için tek yürütücü, kalıcı iş kuyruğu ve tekrar çalıştırma koruması gerekir. Üretim anahtarlarını testlerde kullanmayın.

## Geliştirme ve test

- Node.js 24: `cd cloudflare && npm ci && npm test`.
- Tarayıcı testi: bir terminalde `cd cloudflare && npm run dev:accounts`, diğerinde `python tests/accounts/browser.py`. Playwright ve Chromium gerekir. Testler yapay hesaplar açar, dış piyasa isteklerini engeller ve iki ayrı tarayıcı oturumuyla çalışır.
- Yeni çalışma alanı özellikleri Zip/HTML olarak bir kullanıcının kişisel verisinden oluşturulmaz. Üretim sürümü yalnızca gözden geçirilmiş kod dalından çıkar.

### Telefonda AVWAP-3XG Test Et

Bulut çalışma alanı açıkken **Radar → AVWAP-3XG → Binance USDⓈ-M → Mobilden Başlat**.
**Şimdi Tara** aynı 30 dakikalık stratejiyi çalıştırır; **İşlem Günlüğü** simülasyon kayıtlarını açar.
Telefon ve masaüstü birbirinin pozisyonunu yönetmez; aynı hesapta yeni satırlar **Mobil** ve **Bilgisayar** olarak etiketlenir.
İki kaynak Test Et’te ve Panel raporlarında ayrı filtrelenebilir. Bir telefon tarayıcı profilinde tek sekme çalışır ve gerçek emir gönderilmez.
Uygulama arka plana geçtiğinde telefon botu durur. Yalnız bağlantı kesilirse, ekran açıkken
bot yeniden başlatılmadan takibe döner. Masaüstü ve mobilde ilk geçerli Binance USDⓈ-M
alış/satış fiyatı açık işlemin etkin stop veya kâr hedefini bulmuşsa kalan işlem tam olarak
o fiyattan kapatılır. Fiyat sınırların içindeyse işlem açık kalır. Kapanış zamanı ve fiyatı
kesinti anına yazılmaz. Bu özellik bulutta 7/24 çalışan bot değildir.

Bot panelinde Bilgisayar ve Mobil durumları aynı hesaptaki diğer cihazdan görülebilir.
Durum bildirimleri işlem günlüğünden ayrıdır; bağlantısı kesilen bir cihaz etkin olarak
gösterilmez. Kaydedilmiş oturum normal tarayıcı profilinde parola kaydetmeden geri yüklenir.
Güvenlik için iptal edilmiş veya süresi dolmuş oturumda yeniden giriş gerekir.
Mobil ayarları kaydetmek masaüstü stratejisini ve risk ayarlarını değiştirmez.
