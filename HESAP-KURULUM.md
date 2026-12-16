# PusulaChart kullanıcı hesapları

Masaüstünde profil simgesi → **Profil ayarları**, telefonda **Ayarlar → Profil** yolunu açın. **Hesap oluştur** bölümünde kullanıcı adı, görünen ad ve parola belirleyin. Başka bir cihazda [Giriş yap](https://coinozof.github.io/pusulachart/?hesap=giris) bölümüne aynı kullanıcı adı ve parolayı girin. Bilgisayarda görünen adın altındaki @ ile başlayan kullanıcı adını kullanın. Baştaki @ işareti isteğe bağlıdır. Telefon klavyesinin eklediği baştaki ve sondaki boşluklar kullanıcı adından kaldırılır. Parola yazıldığı gibi değerlendirilir.

- Kullanıcı adı 4–30 karakterdir. İngilizce harfle başlar, rakam ve alt çizgi içerebilir. Büyük ve küçük harfler aynı hesaba gider. Görünen ad değiştirilebilir.
- Parola 15–128 karakterdir. E-posta adresi istenmez. Unutulan parola için kurtarma hizmeti yoktur. Parola yöneticisi kullanın.
- Hesap bilgileri ve avatar rengi sunucuda tutulur. **Açık oturumlar** altında cihazları görüntüleyebilir, tek bir oturumu veya tümünü kapatabilirsiniz. Parola değişikliği tüm oturumları sonlandırır.
- Grafik verileri, yerleşimler ve diğer tarayıcı ayarları cihazda kalır. Cihazı paylaşan kişiler aynı tarayıcının yerel verilerini görebilir. Özel kullanım için ayrı tarayıcı profilleri kullanın.
- **Bu cihazdaki eski profiller ve yedekler** eski yerel sisteme erişir. Açık bir yerel profil varsa **Bulut hesabına giriş yap** veya **Hesap oluştur** düğmesini kullanın. Eski kayıtlar ve yedekler bir bulut hesabında kimlik doğrulaması yapamaz. Yeni hesap oluşturmak eski kayıtları yüklemez veya silmez.

## Eski bilgisayar profilinden ilk bulut hesabına geçiş

Önceki sürümde “Aktif Hesap” ve e-posta adresi görünen profiller tarayıcıda saklanıyordu. O profili kullandığınız bilgisayar ve tarayıcıda [Bulut hesabı oluştur](https://coinozof.github.io/pusulachart/?hesap=bulut) sayfasını açın. Yerel profil açıksa form geçerli kullanıcı adını ve görünen adı önerir. Adları kontrol edin ve yeni bir parola belirleyin. Kullanıcı adı alınmışsa farklı bir ad seçin. Mevcut bulut hesabınız varsa **Giriş yap** seçeneğini kullanın.

Kaydı onayladığınızda kullanıcı adı, görünen ad, avatar rengi, yeni parola ve cihaz etiketi HTTPS ile hesap servisine gönderilir. E-posta, yerel parola özeti ve yerel yedekler gönderilmez. Eski profilin yerel oturumu kapanır. Yerel kayıtlar aynı tarayıcıda kalır. Telefonda bulut kullanıcı adı ve yeni parola ile giriş yapın.

## Yerel doğrulama

Node.js 24 ve npm ile depo kökünden çalıştırın.

```sh
cd cloudflare
npm ci
npm run test:accounts
npm run dev:accounts
```

Yerel uygulama http://127.0.0.1:8789/ adresinde açılır. Aynı sunucuya iki ayrı tarayıcı profiliyle bağlanın. Miniflare test hesaplarını bellekte tutar. Sunucu durunca test verileri silinir.

Yerel sunucu çalışırken Python Playwright ve Chromium kurulu bir ortamda ikinci terminalde depo kökünden `python tests/accounts/browser.py` çalıştırın. Gerekirse `CHROMIUM` değişkenine tarayıcı çalıştırılabilir dosyasının yolunu verin. Test bağımsız tarayıcı oturumları açar ve dış servis isteklerini engeller.

## Yayın sırası

GitHub Actions üzerinden dağıtım ve canlı doğrulama için [Pusula Hesap dağıtımı](cloudflare/HESAP-DAGITIM.md) adımlarını izleyin. Aşağıdaki komutlar doğrudan Wrangler ile dağıtım içindir.

GitHub Pages statik sayfayı sunar. Hesap API'si Cloudflare Workers üzerinde çalışır. Hesap hizmetinin dağıtımı diğer Worker'lardan bağımsızdır.

1. `cloudflare/wrangler.accounts.toml` içindeki Cloudflare hesap kimliğini, Worker adını ve `APP_ORIGIN` değerini doğrulayın. GitHub Pages için kaynak `https://coinozof.github.io` olur. Sonuna proje yolu eklenmez.
2. Cloudflare Workers, SQLite Durable Objects ve istek sınırları için yetkili bir dağıtım ortamında aşağıdaki komutları kullanın. CI ortamında erişim anahtarını gizli değişken olarak saklayın. Depoya veya tarayıcıya eklemeyin.
3. Worker adresinin `index.html` içindeki `ACCOUNT_API` ile eşleştiğini doğrulayın. Varsayılan adres `https://pusula-hesap.coinozof.workers.dev/v1/account` olarak ayarlandı. Alan adı farklıysa uygulamayı yayımlamadan önce düzeltin.
4. Önce Worker'ı doğrulayın. Ardından GitHub Pages'in yayın dalına arayüzü alın. Test hesabıyla iki cihazdan giriş yapıp bir cihazın oturumunu diğerinden sonlandırın.

```sh
cd cloudflare
npm ci
npx wrangler deploy --config wrangler.accounts.toml --dry-run
npm run deploy:accounts
```

## Oturum ve veri sınırları

Her kullanıcı adı için ayrı bir Durable Object kullanılır. Sunucu parolaları rastgele tuz ve scrypt ile doğrular. CPU ve bellek kullanımını gerçek Cloudflare planında kontrol edin. Kayıt ve giriş işlemleri için IP başına dakika başına sırasıyla 5 ve 20 istek sınırı yapılandırılmıştır. Bir hesapta 15 dakika içinde 8 başarısız parola denemesinden sonra geçici sınırlama uygulanır.

Oturum anahtarı 256 bit rastgele üretilir. Sunucu yalnızca özetini saklar. Bir hesabın en fazla 32 açık oturumu olur. Her oturum en geç 7 gün sonra sona erer. Tarayıcı anahtarı sekmeye ait `sessionStorage` alanında tutar. Sayfa yenilendiğinde sunucudan doğrular. Sekmeyi kapatmak sunucudaki kaydı anında sonlandırmaz. Ortak bir cihazda **Çıkış yap** düğmesini kullanın.

Aynı web kaynağında çalışan betikler sekme verilerine erişebilir. Yayın alanında yalnızca güvenilir uygulamalar barındırın. Oturum anahtarlarını ve parolaları günlüklerde tutmayın. Oturum iptali sunucuda hemen geçerlidir. Açık sekmeler profil açıldığında, sekme yeniden görünür olduğunda ve en geç beş dakikada bir sunucuya başvurur. Çevrimdışı çıkışta yalnızca sekme temizlenir.

Hesabı silmek için mevcut parola ve kullanıcı onayı gerekir. İşlem sunucudaki hesap ve oturum kayıtlarını kaldırır. Yerel grafikler ve eski yedekler korunur.
