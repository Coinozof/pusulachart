# PusulaChart — proje çalışma talimatları

- Önce README.md ve CALISMA-ALANI.md dosyalarını okuyun; ilgili özellik belgelerini ve testleri de inceleyin.
- Masaüstü ve telefon aynı kod tabanını kullanır. Mevcut kullanıcı ayarları, oturumlar, çizimler, alarmlar, açık ve kapanmış sanal işlemler korunmalıdır. Kişisel veri, parola, API anahtarı veya gerçek hesap yedeği depoya eklenmez.
- Botlar yalnız sanal test modunda çalışır. Stratejiler ayrı kalır; görünüm değişiklikleri strateji kurallarını değiştirmemelidir. Mum kapanışı ve ileriye bakmayan tarihsel test esastır. Komisyon, kayma, fonlama kapsamı, gerçekleşmiş/açık sonuçlar ve örneklem belirtilmelidir.
- REV-CZF değişikliklerinde grafik ve alarm motoru aynı kapanmış mum verisiyle aynı sinyal üretmelidir. Onaylı ayarları koruyun; kullanıcı talimatı olmadan yeni strateji veya risk kuralını canlıya almayın.
- Yalıtılmış dalda değişiklik yapın. İlgili testlere ek olarak CI'daki masaüstü/iPhone kontrollerini çalıştırın. Başarısız testi devre dışı bırakmayın.
- Dağıtım izni ve test başarısı sonrası ilgili canlı dosya/sürüm ve gerekiyorsa Cloudflare Worker doğrulanır. Yerel, aday, birleştirilmiş ve canlı durumlar ayrı bildirilir.
- Tekrarlanabilir test/yayın akışı: .agents/skills/pusulachart/SKILL.md.
