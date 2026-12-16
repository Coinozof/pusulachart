# Pusula Hesap dağıtımı

Bu işlem yalnızca `pusula-hesap` Worker'ını yapılandırır. `pusula-veri`, DNS ve site arayüzü ayrı yönetilir.

1. [Cloudflare API Tokens](https://dash.cloudflare.com/profile/api-tokens) altında **Create Token → Create Custom Token** seçin. **Account → Workers Scripts → Edit** iznini yalnızca `wrangler.accounts.toml` dosyasındaki hesaba verin. Bu izin aynı hesaptaki diğer Worker kodlarına da erişebildiği için kısa süreli bir anahtar kullanın. Global API Key kullanmayın.
2. [GitHub Actions sırlarına](https://github.com/Coinozof/pusulachart/settings/secrets/actions/new) `CLOUDFLARE_API_TOKEN` adıyla kaydedin. Anahtarı sohbete, dosyalara veya Actions değişkenlerine yazmayın.
3. [Pusula Hesap - Cloudflare](https://github.com/Coinozof/pusulachart/actions/workflows/pusula-hesap.yml) sayfasında **Run workflow → main → Run workflow** seçin. Sır eklemek tek başına dağıtımı başlatmaz.
4. Özet bölümünde **pusula-hesap yayımlandı ve iki oturumla doğrulandı** sonucunu bekleyin. GitHub Pages arayüzünü bu aşamadan sonra yayımlayın.

İş akışı, main dalında listelenen hesap dosyaları değiştiğinde de çalışır. Anahtar eksikse otomatik çalışmada yalnızca testler yapılır ve uyarı verilir. Elle başlatılan dağıtım eksik anahtar varsa başarısız olur. Tek seferlik dağıtım için başarılı testten sonra Cloudflare anahtarını iptal edin ve GitHub sırrını kaldırın.

Canlı test, varsayılan `https://pusula-hesap.coinozof.workers.dev/v1/account` uç noktasında rastgele bir deneme hesabı oluşturur, ikinci oturumu açar, iki oturum arasında çalışma alanını karşılaştırır, eski sürüme yazmayı reddeder, ilk oturumu iptal eder ve deneme hesabını siler. Alan adı farklıysa hem test adresini hem de arayüzdeki ACCOUNT_API değerini güncelleyin. Test geçmeden arayüzü açmayın.
