---
name: pusulachart
description: PusulaChart web/mobil, bot, gösterge veya Cloudflare servisi üzerinde değişiklik yaparken ilgili kaynakları, sanal test güvenliğini, eşitlemeyi ve yayın doğrulamasını uygulamak için kullan.
---

1. Depo kökündeki AGENTS.md, README.md ve CALISMA-ALANI.md'yi okuyun; iş kapsamıyla ilgili belgeleri ve testleri belirleyin.
2. Mevcut davranışı ve kullanıcı kayıtlarıyla uyumluluğu doğrulayın. Yalnız istenen değişikliği yapın.
3. Strateji için kapanmış Binance USD-M mumlarıyla, ertesi mum bilgisi kullanmadan ve maliyet varsayımlarını belirterek karşılaştırmalı sanal test yapın. Grafik/alarm uyumu ve tekrar sinyal önleme kontrollerini kapsayın.
4. Arayüz için masaüstü ve 320/390/430 px telefon görünümlerinde ilgili akışı deneyin. Tema ayarı, kaydetme ve tekrar açma davranışını sınayın.
5. İlgili testlerin ve GitHub Actions'ın tamamını kontrol edin. Cloudflare değişikliklerinde mevcut bağlamaları ve gizli değerleri koruyun.
6. Kullanıcı izin verdiyse yayına alın; canlı dosya ve ilgili servis sürümlerini doğrulamadan canlı demeyin. Gerçek emir gönderilmez.
