# ICT / ICT Rejim: bağımsız SMC ek onayları

Mevcut kurallar ve varsayılanlar değişmez. Radar ve grafik Ayarlar kartında dört kapalı, bağımsız deneysel seçenek bulunur. Ayar değişikliği yalnız yeni başlatılan Test Et oturumuna uygulanır. Gerçek emir gönderilmez; yeni veri kaynağı yok.

- Likidite kümeleri: onaylanmış aynı tür pivotlar, önceki ATR'nin %15'i aralığında (tüm küme genişliği), en az iki üye; dış kenar geçilmeden küme süpürülmüş sayılmaz. Küme geçilince üyeleri tüketilir.
- BOS / CHoCH: önceki mum kapanışından bilinen son teyitli pivot, kapanışla kırılırsa yön belirlenir. İlk/aynı yön BOS, ters yön CHoCH. Yeni kurulum için sweep sonrası aynı yönlü teyit gerekir. Skor: BOS 1, CHoCH 2 (olasılık veya kanıtlı kârlılık değil).
- Seans: Tokyo 09–13, Londra 07–10, New York 08–11 yerel saat. Tamamlanan ve eksiksiz baz mumlardan tepe/dip; bir sonraki sinyal mumunda kullanılabilir. IANA saat dilimleriyle yaz saati; 24/7 kripto için deneysel referans pencereleri, borsa açılış saati iddiası değil.
- FVG/OB kalitesi: FVG genişliği ≥ 0,15 önceki ATR; MSS gövdesi ≥ 1 önceki ATR; oluşum mumu hacmi ≥ 1,2× önceki 20 kapalı sinyal mumunun ortalaması. En az 2/3, OB için ayrıca bölge mumlarının ortalama hacmi ≥ 0,8×. Hacim, gerçek alış/satış hacim farkı değildir. Sonraki kapalı mumlarla doluluk ve ilk temas izlenir; çakışan ardışık FVG kapsamı bilgi olarak saklanır, boşlukları yapay olarak birleştirmez.

Referans: https://github.com/joshyattridge/smart-money-concepts (MIT), uygulama bağımsız ve nedensel, Python paketinin geçmişe yazan çıktıları kullanılmadı. 2/4/6 saatlik geçmiş Binance USD-M verilerinde komisyon, kayma ve fonlama ile ön test; optimizasyon yapılmadı. Sonuçlar kârlılık garantisi değildir. Varsayılanları değiştirmek için ayrı karşılaştırma ve onay gerekir.
