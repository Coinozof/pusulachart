# ICT Knowledge Library — bağımsız kalite çalışması

Kaynak: [SrsBlack/ict-knowledge-library](https://github.com/SrsBlack/ict-knowledge-library), README ve kavram kataloğu; algoritma değil, tanım arşivi. Lisans belirtilmediği için kaynak metin/kod kopyalanmadı; aşağıdaki kurallar bağımsız kripto uyarlamalarıdır. Kaynakta yer alan güven etiketleri piyasa başarı garantisi değildir.

## Kapsam karşılaştırması

- Mevcut ICT: likidite süpürmesi, eşit dip/tepeler, MSS, BOS/CHoCH, displacement, FVG/OB/breaker/OTE/Silver Bullet, IFVG/BPR, bölge durumu, SMT/CISD, HTF teyitleri, PO3 ve açılış boşlukları; tekrar uygulanmadı.
- Araştırılan farklar: [ADR aşırılık](https://github.com/SrsBlack/ict-knowledge-library/blob/main/concepts/15-sessions/london-session-avoidance.md), [haftalık açılış yönü](https://github.com/SrsBlack/ict-knowledge-library/blob/main/concepts/31-models/ict-day-trading-model.md), [IPDA](https://github.com/SrsBlack/ict-knowledge-library/blob/main/concepts/23-ipda/ipda-data-ranges.md), [likidite yolu](https://github.com/SrsBlack/ict-knowledge-library/blob/main/concepts/02-liquidity/low-resistance-liquidity-run.md), [iç içe FVG](https://github.com/SrsBlack/ict-knowledge-library/blob/main/concepts/06-fair-value-gaps/nested-fvg.md).
- Seçildi (varsayılan kapalı): ADR (önceki kapanmış UTC gün > önceki beş gün ADR × 2 ise giriş yok), UTC Pazartesi açılışına göre yön, IPDA yalnız Rejim 2 saatlik seçimde. ADR ve haftalık açılış FX saat/pip kurallarının 24/7 USD-M kripto uyarlamasıdır. IPDA önceki ay başına geriye 20/40/60 tam kripto günü, alınmamış seviyeler; ileriye çizilen orijinal takvim projeksiyonu uygulanmadı.
- Seçilmedi: engel sayısı çok değişken, iç içe FVG örnek sayısı yetersiz; Unicorn tam doğrulaması, Forex pip/CBDR, faiz/COT, haber karartması ve demo Zircon için ek güvenilir veri veya daha kesin tanımlar gerekli. Kullanıcıdan izin olmadan yeni veri sağlayıcısı bağlanmadı.

## Geçmiş test

20 ortak Binance USDⓈ-M paritesi, kesintisiz önbellek kapanmış 1h mumlar, 2023-01-01–2025-01-01 ve 2025-11-01–2026-12-01 (UTC, bitiş hariç). İki dönemin tüm sonuçları yanyana; bunlar araştırmada daha önce görülen dönemler, gerçek dış örneklem değildir. Komisyon %0,05 ve kayma %0,02 her taraf, eldeki tarihsel fonlama dahil; eski dönem fonlama kısmi. Rejim: 1000 USDT ortak kasa, 1x nominal sınır, %1 risk, aynı anda en fazla 3, kapanmamış pozisyonlar son fiyatla değerlenir; 2/4/6 saat bağımsız ve birlikte. Bağımsız ICT: seçili 2022 varsayılanı, günlük yön, 100 USDT nominal/işlem, 2R asgari, 0 TP1, kapanan işlemler toplamı; ortak kasa değildir; açık işlemler ayrı sayılır. Getiri veya gelecekte kârlılık garantisi yok.

### Rejim birleşik ve 2 saat

| Aday | 2023–24 birleşik net USDT / DD / kapalı | 2025–26 birleşik net USDT / DD / kapalı | 2023–24 2s | 2025–26 2s |
|---|---:|---:|---:|---:|
| baseline | -75.98 / 25.61% / 191 | +360.41 / 10.83% / 96 | -124.29 / 21.21% / 95 | +186.31 / 4.31% / 40 |
| adr | -19.79 / 21.89% / 184 | +369.79 / 10.77% / 90 | -77.54 / 18.72% / 90 | +166.48 / 4.31% / 37 |
| path | -139.55 / 27.84% / 162 | +313.67 / 9.71% / 80 | -138.47 / 21.70% / 79 | +170.32 / 4.32% / 37 |
| nested | -24.18 / 5.40% / 12 | +31.19 / 1.45% / 6 | -0.10 / 3.06% / 8 | +53.03 / 1.45% / 3 |
| ipda | +26.99 / 25.59% / 242 | +301.12 / 12.36% / 116 | -10.51 / 16.55% / 123 | +199.79 / 5.29% / 51 |
| week | +172.70 / 9.17% / 112 | +295.85 / 5.92% / 64 | +130.63 / 7.58% / 38 | +96.70 / 4.21% / 25 |

### Bağımsız ICT: kapanan işlemler net USDT (adet), her işlem 100 USDT

| Aday | 2023–24 2s | 4s | 6s | 2025–26 2s | 4s | 6s |
|---|---:|---:|---:|---:|---:|---:|
| baseline | -9.18 (61) | -46.96 (39) | -26.82 (41) | +3.96 (43) | +3.63 (17) | -8.78 (23) |
| adr | -9.18 (61) | -46.88 (38) | -13.44 (38) | -0.40 (42) | +3.63 (17) | -1.26 (20) |
| path | -18.92 (54) | -44.26 (29) | -29.65 (34) | -9.23 (40) | +9.38 (14) | -13.48 (17) |
| nested | -4.90 (5) | +0.62 (2) | -2.70 (2) | +16.13 (4) | +0.00 (0) | +0.00 (0) |
| ipda | +11.04 (124) | -52.74 (75) | -25.60 (68) | -13.58 (98) | -28.44 (47) | -12.64 (43) |
| week | -8.87 (41) | -44.88 (31) | -31.96 (33) | -16.70 (28) | +8.31 (12) | -5.39 (16) |


## Karar

ADR birleşik Rejim performansını iki dönemde artırdı; bağımsız 6s zararını azalttı. Haftalık açılış birleşikte 2023–24 artıya geçti, yakın dönem neti düştü ancak DD ciddi azaldı; bağımsız 4s iki dönemde daha iyi. IPDA 2s Rejim netini iki dönemde artırdı, yakın dönemde DD biraz arttı; diğer zamanlarda ve bağımsız botta karışık/zayıf, bu nedenle sadece Rejim 2s. Her seçenek araştırma ayarıdır, diğer zamanlarda ve birleşimlerde kârlılık iddiası yok. Bütün seçenekler kapalıyken mevcut motor aynı; yeni ağ isteği veya emir gönderimi yok.

## Tek ICT kartı
25 Aralık: Ayrı eski rejim kartı ve çalışma örneği kaldırıldı. Tek ICT kartında bağımsız sabit tutar, seçili model ortak kasa (1/2/4/6 saat), otomatik BTC rejimi ortak kasa (2/4/6 saat) seçilir. Ortak kasa aynı anda en fazla 3 pozisyon ve 1x nominal; kısmi TP bağımsız modda. Otomatik mod eski 48 saat çıkışı ve BTC 30 günlük rejim kurallarını korur. IPDA yalnız otomatik 2s. Mevcut ayarlar ve geçmiş kayıtlar silinmez, eski ayrı çalışma otomatik başlatılmaz.
