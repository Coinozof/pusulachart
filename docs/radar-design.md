# Radar bot arayüzü: ortak tasarım kuralı

- Bir bot için yapılan tasarım ve tema değişiklikleri, işlevleri değiştirmeden diğer tüm Radar bot kartlarında da uygulanır. Masaüstü ve telefon aynı durum dilini kullanır. Botları ayırt etmek için yalnız kimlik rengi ve iki yan zeminin tonu değişir. CZF MTF açık limon, AVWAP-2X açık kırmızı kullanır; tarama durumunun renkleri bot paletinden bağımsızdır.
- Kart açan düğme `aria-expanded` değerini gerçek açık durumla eşler ve kartı `aria-controls` ile ilişkilendirir. Açıkken ortak kenarlık vurgusu görünür; kapanınca kaldırılır. Yerel `details` için aynı görünüm `open` üzerinden uygulanır. Yalnız işlem başlatan düğmeler kart açmış gibi gösterilmez.
- Tarama simgesi düğme alanına ortalanır. Yalnız gerçek tarama sırasında halkalar ve çubuk yeşil, çubuk hareketlidir. Beklerken veya dururken simge kırmızı ve sabittir. Hareketi azaltma tercihinde renk ve erişilebilir durum etiketi korunur.
- Yeni bot kartlarında da dar telefon görünümünde taşmayı, aç/kapat vurgusunu ve tarama durumlarını kontrol et.
