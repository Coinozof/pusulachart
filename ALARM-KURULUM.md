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

## Bir alarmı telefon ve bilgisayarda kullanma

1. Her iki cihazda aynı GitHub Pages adresini açın ve **Alarm → Ayarlar → Arka planı aç** ile tarayıcı bildirimlerini kaydedin.
2. Bilgisayarda **Alarm → Ayarlar → Cihaz eşleştir → Eşleştirme kodu oluştur** seçeneğini kullanın. Mevcut etkin sabit fiyat alarmlarını taşımak için aktarım kutusunu işaretli bırakın.
3. Diğer cihazda **Cihaz eşleştir** bölümüne kodu girin. Kod tek kullanımlıktır ve beş dakika geçerlidir. Eşleştirmeden sonra iki cihazda **2 bağlı cihaz** görünür.
4. Sistem bildirimi açık Binance Spot sabit fiyat alarmını bir cihazda kurun. Diğer cihazın **Alarmlar** listesinde **Ortak** etiketini kontrol edin. Eklemeler, düzenlemeler, durdurmalar ve silmeler liste açılınca veya sayfa görünürken en geç bir sonraki eşitlemede yansır.
5. Fiyat koşulu tetiklendiğinde eşleştirilmiş cihazların tarayıcılarına bildirim gönderilir. Aynı tetiklenmeyi her cihazda **Kayıtlar** sekmesinde görebilirsiniz.

**Bu cihazı ayır** seçeneği o cihazı ortak listeden çıkarır. Grupta başka cihaz kalmadığında son cihaz ortak alarmların bir kopyasını kendi yerel listesinde alır. Ortak alarmların bildirim kanalı tarayıcıdır. Mevcut Telegram ve Discord bağlantıları cihazdaki diğer uyumlu fiyat alarmları için kullanılabilir.

## Telegram ve Discord bildirimi (ücretsiz, tarayıcıdan bağımsız)

Tarayıcı bildirimi telefon kapalıyken en fazla 1 saat bekler ve iPhone’da ana ekrana eklenmiş uygulama ister. Telegram ve Discord mesajları ise telefon yeniden açılınca da ulaşır, tarayıcı gerekmez.

**Telegram**

1. Telegram’da @BotFather’a `/newbot` yazın, bot adını belirleyin ve verdiği bot kodunu kopyalayın.
2. Cloudflare → pusula-alarm → Settings → Variables and Secrets altında `TELEGRAM_BOT_TOKEN` adlı bir Secret ekleyin, yeni sürümü dağıtın. (Komut satırı: `npx wrangler secret put TELEGRAM_BOT_TOKEN`)
3. PusulaChart → Alarm → **Telegram ve Discord bildirimi** → **Telegram’ı bağla**. Açılan bağlantıda botta **Başlat**’a dokunun. Bağlantı en geç 1 dakikada tamamlanır.

**Discord**

1. Sunucunuzda kanal ayarları → Entegrasyonlar → Webhooklar → Yeni webhook → URL’yi kopyalayın.
2. PusulaChart → Alarm → **Discord webhook adresi** alanına yapıştırıp **Discord’u kaydet**’e basın.

Kanalları denemek için **Sunucudan test bildirimi gönder** düğmesini kullanın. Cihaz kayıt kodu bu kanallar için de ilk bağlantıda bir kez istenir. Alarm kurarken **Sistem bildirimi** seçeneği açık olmalı; arka plan alarmı olarak yalnızca bu seçenek açık alarmlar sunucuya gider.

## Sınırlar

- Sunucu fiyatı dakikada bir kontrol eder. Bir dakika içinde seviyeyi geçip geri dönen hareketler kaçabilir.
- Binance Spot fiyat alarmlarına ek olarak, RSI alarmı ortak sunucuya kaydedilebilir. Diğer gösterge ve çizim alarmları açık PusulaChart sekmesinde değerlendirilir.
- Bir alarm için tüm kanallar denenir; ulaşmayan kanal sonraki dakikalarda yeniden denenir. Telegram’da bot engellenirse, Discord’da webhook silinirse o kanal otomatik kaldırılır.

## Gösterge alarmı kanalları

Telefon ve masaüstü için cihazları Alarm Merkezi’nde eşleştirip her cihazda arka planı açın. Cihaz türü, güncel HTML ile sunucu eşitlemesinde kaydedilir. Telegram ve Discord, alarmı kurduğunuz cihazda mevcut bağlantıları kullanır. Yerel alarmda webhook, alarmda belirtilen HTTPS adresini kullanır.

## Sunucu tarafında RSI

Paketin içindeki index.html ve cloudflare dosyalarını GitHub deposuna, klasör yapısını koruyarak yükleyin. indicator-library.mjs sürümlü gösterge tanımlarını içerir. Kayıtlı RSI alarm ayarları bu güncellemeyle uyumludur. Worker’ın mevcut ALARMS bağlantısı ve dakikalık cron tetikleyicisi kullanılır. GitHub Pages ve Cloudflare dağıtımları tamamlanınca cihaz eşleştirmesini kontrol edin.

Grafikte RSI alarmını açın. Binance Spot paritesini, zaman dilimini, koşulu ve eşiği seçin. Cihazlar kapalıyken sunucuda izle kutusunu işaretleyin, RSI uzunluğunu doğrulayın ve sıklığı Mum kapanışında bir veya Yalnızca bir kez seçin. Bildirim alacak eşleştirilmiş cihazları Bildirimler sekmesinden seçebilirsiniz. Kanal seçimini değiştirmezseniz sistem bildirimi varsayılan olarak eşleştirilmiş cihazlara gönderilir.

İlk sürüm kapanış fiyatı RSI, 1–200 arası RSI uzunluğu, sabit 0–100 eşiği ve dakikadan haftaya kadar zaman dilimlerini destekler. CZF VWAP, özel Pine ve webhook bu sunucu seçeneğinin dışında kalır. Worker her çalıştırmada en fazla altı parite ve zaman dilimi grubunu işler. Aynı gruptaki alarmlar tek mum isteğini paylaşır ve kalan gruplar sonraki çalıştırmalara kalabilir.

## Fiyat kapanışı ve izleme listesi

Alarm ayarlarında **Fiyat** kaynağını, Binance Spot paritesini, zaman dilimini ve sabit eşiği seçin. **Cihazlar kapalıyken sunucuda izle** seçeneği fiyatı ilgili mum kapanışında değerlendirir. **Parite kapsamı** seçili bir izleme listesindeki Binance Spot paritelerine aynı eşiği uygular. Bir kez veya her uygun kapanışta tetikleme seçilebilir.

## iPhone kilit ekranı testi

PusulaChart’ı Safari’den Ana Ekran’a ekleyip simgesinden açın. Arka plan bildirimlerine izin verdikten sonra **Alarm → Ayarlar → Kilit ekranı testi** düğmesine dokunun ve telefonu kilitleyin. Test en az 45 saniye sonraki ilk dakika kontrolünde gönderilir. Telefon açıldığında **Kayıtlar** bölümünden sonucu inceleyebilirsiniz. Sağlayıcı kabulü sunucu teslimatını gösterir. Kilit ekranının bildirimi göstermesi iOS bildirim izinlerine, Odak moduna ve cihaz bağlantısına bağlıdır. [WebKit Web Push rehberi](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)

İsteğe bağlı e-posta için alarm Worker’ında RESEND_API_KEY, doğrulanmış gönderici adresi ALARM_EMAIL_FROM ve belirlenmiş alıcı adresi ALARM_EMAIL_TO ayarlanır. Bu değişkenler olmadan E-posta bağlı görünmez. Değerleri GitHub’a eklemeyin.

## Hyperliquid geniş tasfiye haritası

Grafik önce ayarlardaki veri Worker’ını (`pusula-veri`), ardından alarm Worker’ını ve Ironflow’un açık haritasını dener. Geniş harita BTC, ETH, SOL ve HYPE için ±%30 fiyat aralığı ister. Sunucu her paritenin sonucunu on dakika saklar.

### `pusula-veri` kurulumu

1. Bu dizindeki `market-worker-liquidations.mjs` ve `liquidation-map.mjs` dosyalarını `pusula-veri` kaynak koduna ekleyin. Mevcut giriş dosyasına aşağıdaki import ve export ifadelerini ekleyin.

   ```js
   import { marketLiquidationResponse } from './market-worker-liquidations.mjs';
   export { MarketLiquidationStore } from './market-worker-liquidations.mjs';
   ```

2. Mevcut `fetch(request, env)` işleyicisinin başına aşağıdaki iki satırı ekleyin. Diğer istekler mevcut işleyicide devam eder.

   ```js
   const liquidation = await marketLiquidationResponse(request, env);
   if (liquidation) return liquidation;
   ```

3. `pusula-veri` dağıtım yapılandırmasına `MARKET_LIQUIDATIONS` Durable Object bağlamasını ve `MarketLiquidationStore` için yeni bir SQLite geçişi ekleyin. Aşağıdaki geçiş etiketi bu Worker’daki diğer etiketlerden farklı olmalı.

   ```toml
   [[durable_objects.bindings]]
   name = "MARKET_LIQUIDATIONS"
   class_name = "MarketLiquidationStore"

   [[migrations]]
   tag = "market-liquidations-v1"
   new_sqlite_classes = ["MarketLiquidationStore"]
   ```

4. `pusula-veri` → **Settings** → **Variables and Secrets** altında `IRONFLOW_API_KEY` adlı **Secret** ekleyin. `pusula-veri` yapılandırmasıyla dağıtın. Bu dizindeki `wrangler.toml` yalnızca `pusula-alarm` dağıtımı içindir.
5. Dağıtımdan sonra `/ping` ve `/chart` isteklerini ve `/api/market/liquidation-map?coin=BTC` yanıtında `range_pct: 30` değerini kontrol edin.

`pusula-alarm` yapılandırmasını kullanan mevcut kurulumlar aynı Secret ile çalışmaya devam eder.
