# Ortak Binance vadeli veri motoru

Canlı grafik, favori mini grafikleri, fiyat/derinlik, Radar metrikleri ve sanal botların USD-M/COIN-M kamuya açık veri istekleri ortak bir istemci üzerinden geçer. Strateji, işlem kayıtları ve gerçek emir yolları değiştirilmez.

- Varsayılan güvenli bütçe: aynı tarayıcı profili için kayan 60 saniyede **600 istek ağırlığı / 120 sorgu**; arka plan işlerine ayrılan sınır 500 ağırlık / 100 sorgudur. Kalan pay açılan grafik, parite kataloğu ve gerçek alış/satış kotasyonlarına ayrılır. En fazla üç eşzamanlı ağ isteği ve kısa süreli patlama sınırı uygulanır.
- Web Locks ve yerel bütçe tablosu desteklendiğinde aynı tarayıcının sekmeleri tek bütçeyi kullanır. Ayrı fiziksel cihazlar veya tarayıcı profilleri birbirlerinin tüketimini ölçemez; Binance aynı IP'de diğer uygulamaları da sayabilir. Görülebilen gerçek IP ağırlığı 1800'e ulaşırsa önleyici bekleme, 429/418 yanıtında ise borsanın dönüş süresine uyulur.
- Eşzamanlı aynı kaynak/parametre isteği tek ağ sorgusunda birleştirilir. USD-M kapalı mumların doğrulanmış zaman aralıkları, komşu sayfalar dahil, başka botların aynı alt aralık taleplerini karşılar. Canlı alış/satış fiyatları sonuçlandıktan sonra önbelleğe alınmaz. Spot, USD-M ve COIN-M birbirinin yerine kullanılmaz. Eksik/geçersiz mum dizisi üretilemez.
- Bot durdurulduğunda kendisine ait bekleyen istek iptal edilir; aynı veriyi bekleyen başka bot varsa o istek bağımsız olarak tamamlanabilir. İlk açılışta büyük listeler için geçmiş yüklemesi zaman alabilir; sonuçları hızlandırmak adına eksik veriyle işlem açılmaz.

Binance resmî başvuru: [USD-M piyasa verisi ve ağırlıklar](https://developers.binance.com/en/docs/catalog/core-trading-derivatives-trading-usd-s-m-futures/api/rest-api/market-data), [genel sınırlar](https://developers.binance.com/en/docs/products/derivatives-trading-usds-futures/general-info). Bu bütçe, tüm IP tüketiminin garantisi değil, PusulaChart'ın muhafazakâr yerel payıdır.
