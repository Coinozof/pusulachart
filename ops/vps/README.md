# PusulaChart: yeni adres ve VPS hazırlığı

Bu bir hazırlık dalıdır. Mevcut yayın, Cloudflare hesap verileri, bot ayarları ve işlem günlüğü değiştirilmez. Sunucu erişimi doğrulanmadan yeni DNS veya bot çalışması etkinleştirilmez.

## A. VPS bağlantısını kanıtla

Aday: mevcut onaylı Hetzner CX23 (IPv4, Falkenstein), yoksa DigitalOcean Basic (Frankfurt). Sağlayıcı/bölge adı Binance erişiminin garantisi değildir. NTP saati doğru olan seçilen sunucuda Node 22+ ile, depo checkout'undan:

```sh
node ops/vps/quote-preflight.mjs 12
```

Bu, iki USDⓈ-M paritesi için yaklaşık bir dakikalık alış/satış kotasyonu testidir; API anahtarı istemez veya özel işlem verisi göndermez. İlk 403/451 veya kota reddinde durur. Çalıştırılan VPS üzerinde `ok: true` görülmeden arka plan servisi açılmaz. Ardından aynı VPS üzerinde daha uzun test yapılır. 403 devam ederse kaynağı izinli sağlayıcı ile doğrula; erişim kısıtlamasını aşmaya çalışma.

## B. Kalıcı HTTPS adresini paralel hazırla

1. Alan adının sahibini ve DNS erişimini doğrula. Alan adını VPS'ye yöneltmeden önce mevcut GitHub Pages adresini çalışır halde tut. Aşağıdaki örnek değer yerine **onaylanan ve sahipliği doğrulanmış** tam alan adını kullan.
2. Caddy için `PUSULA_DOMAIN` ortam değişkenini ayarla ve `node ops/vps/stage-site.mjs /srv/pusulachart/public https://ornek.example.net` ile boş hedefe yalnızca herkese açık uygulama dosyalarını çıkar. Hesap verilerini veya sunucu anahtarlarını web köküne koyma. Aynı komut ikinci çalıştırmada eski yayının üzerine yazmaz.
3. Cloudflare hesap, alarm ve eski paylaşım servislerinde `APP_EXTRA_ORIGIN` değerini tam olarak yeni `https://...` adresine ayarla. Eski adresi kaldırma. Hesap ve alarm erişiminde joker CORS veya Origin yeniden yazımı yoktur.
4. Caddy ile DNS ve HTTPS hazır olunca yeni adreste masaüstü ve iPhone ile giriş, profil, Test Et günlüğü, uyarılar ve ikinci cihaz eşitlemesini doğrula. Alan adı değiştiği için yeni adreste bir kez giriş ve gerekiyorsa iPhone Ana Ekran uygulaması ile bildirim kaydı gerekir. Eski sitede kalan verileri önceden eşitle; site verilerini silme veya eski uygulamayı erken kaldırma.
5. Bu kontrol süresince eski siteyi yönlendirme. Sorun çıkarsa yeni siteyi tanıtma/etkinleştirme; eski adres ve özel çalışma alanı aynen kalır.

## C. Botu bağla

Doğrulanmış VPS bağlantısıyla önce stop/hedef gözlem denemesi (salt okunur, hesap bazlı, en fazla 48 saat) çalıştırılır. Bu pakette otomatik işlem, emir, günlüğe yazma ve strateji devralma yoktur. VPS gözleminden geçerli veriyi kanıtlamadan bunlara geçilmez. Telefon ve bilgisayar kapalıyken takip, ancak sunucu çalışanının bağımsızlığı ve veri boşluğu davranışı doğrulandıktan sonra devreye alınır.

### VPS üzerinde cihaza bağlı olmayan deneme

Fiyat ön kontrolü geçince, kurulum taslağındaki `pusulachart-shadow.service` ayrı, yetkisiz bir sistem kullanıcısıyla çalışır. Başlangıç dosyası yalnızca denemeye açıkça seçilen Test Et satırlarını içerir; parolalar, API anahtarları, pozisyon büyüklükleri veya hesap dökümleri kullanılmaz. Makinenin web kökü ile deneme sonucu ayrı dizinlerdedir. Gözlemler özel sonuç dosyasına kaydedilir, yeniden başlasa bile ilk gözlem ve 48 saatlik son tarih korunur. Onaylanmayan yanıt kodunda (403 dahil) durur. Bu servis VPS'de gözlemi yapar; PusulaChart paneline otomatik kayıt aktarımı/devralma bu taslakta etkin değildir.
