# PusulaChart · Cloudflare alarm kurulumu

GitHub Pages ön yüzü sunar. Mevcut pusula-veri grafik verilerini sağlar. Aynı hesaptaki pusula-alarm Worker’ı, dakikalık Cron ve SQLite tabanlı Durable Object ile cihaz aboneliklerini, VAPID anahtarlarını, bekleyen bildirimleri ve tamamlanan alarmları saklar. VPS gerekmez.

## Yayın

1. Bu dosyaları Coinozof/pusulachart deposunun GitHub Pages tarafından yayımlanan dalına ekleyin. index.html ve alert-sw.js aynı dizinde olmalı.
2. Cloudflare Workers & Pages altında yeni bir Worker için GitHub deposunu bağlayın. Uygulama adı pusula-alarm, kök dizin cloudflare, dağıtım komutu npx wrangler deploy olmalı. Wrangler dosyası Cron ve Durable Object tanımlarını içerir.
3. pusula-alarm → Settings → Variables and Secrets altında DEVICE_ENROLLMENT_KEY adlı bir Secret ekleyin. Parola yöneticisiyle en az 32 karakterlik rastgele bir kod oluşturun ve kaydedin. Yeni sürümü dağıtın. Bu kod yalnızca bildirim alacak cihazlarda kayıt sırasında kullanılır.
4. Workers & Pages altında pusula-alarm adresini, ALARMS bağlamasını ve dakikalık Cron tetikleyicisini kontrol edin. https://pusula-alarm.coinozof.workers.dev/api/alert-push/config adresinde publicKey ve enrollmentRequired görünmeli. İlk aktif alarm fiyat verisi alana kadar feedOnline false olabilir.

Komut satırından yayımlamak için Node.js 24 bulunan bir bilgisayarda cloudflare dizininde aşağıdaki komutları çalıştırabilirsiniz. Yayından sonra bilgisayarı kapatabilirsiniz.

```sh
npm ci
npm test
npx wrangler login
npm run deploy
npx wrangler secret put DEVICE_ENROLLMENT_KEY
```

## Cihazı bağlama

PusulaChart’ı açın. Alarm bölümündeki cihaz kayıt kodunu girin, **Arka planı aç** düğmesine dokunun ve bildirim izni verin. iPhone veya iPad’de siteyi Ana Ekran’a ekleyip uygulamayı oradan açın. Her cihaz kendi alarm listesini eşitler. Bir Binance Spot sembolü için sabit fiyat alarmı kurun ve sistem bildirimi seçeneğini açın. Eşitlenen alarm sayısını kontrol edin. Yerel test düğmesi yalnızca o cihazdaki ses ve bildirimi sınar. Uçtan uca doğrulama için sayfa kapalıyken kurulmuş bir fiyat alarmının gerçekleşmesi gerekir.

Dakika içinde gerçekleşip geri dönen geçişler kaçabilir. İlk örnek başlangıç fiyatını belirler. Arka plan sesi cihazın bildirim ayarlarına bağlıdır. Geçici teslim hataları yeniden denenir. Tarayıcı aboneliğini iptal ettiğinde cihaz kaydı silinir.
