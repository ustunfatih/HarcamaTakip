# HarcamaTakip 4.1 · Canlı ortam

[Canlı uygulama](https://butce.ustunfatih.com/) · [Analiz](https://butce.ustunfatih.com/#lab) · [Taksitler](https://butce.ustunfatih.com/#plans)

## Yayın kaydı

| Öğe | Değer |
| --- | --- |
| Tarih | 23 Aralık 2026 |
| Vercel projesi | `harcama-takip` |
| V4.1 dağıtımı | `dpl_HHHPFUZuBtpVpA8YH6bJrHccXuNG` |
| V4 yayın paketi | `.private.local/releases/v4-b9ante/` |
| V4 kaynak ve yayın arşivi | `.private.local/archive/v4-20261223-pudra/` |
| Önceki V4 dağıtımı | `dpl_96LMoTrbyfJzgycM9dMxtw2Xdg3B` |
| Önceki V3 dağıtımı | `dpl_HP6DkDtrMcZrYJMGsaE5jsy7bohU` |
| V3 kaynak sürümü | `71b422b83d084ba6bdee748805fdf4facfb7216b` |
| V3 arşivi | `.private.local/archive/v3-71b422b8/` |

V4 bağımsız bir paket olarak doğrudan Vercel’e gönderildi. GitHub’daki `main` dalı V3 kaynaklarını taşıyor. Bu daldan yeni bir otomatik üretim dağıtımı V4’ün yerini alabilir. Gelecek web yayınlarında aşağıdaki V4 paketini kullan. Yerel V3 dosyaları ve mobil uygulama çalışma kopyası değişmedi.

## V4.1 görünüm güncellemesi

Önizleme `dpl_HYyEn7mSCtJv6dJUhMRxMfVnnxRy` ve üretim aynı 68 dosyayı kullanır. Yeni arayüz `v4-6be8398e248ccad502.js` dosyasında. Oturum ve YNAB eşitleme kodu değişmedi. Eski Orman tercihi arayüzde Pudra olarak okunur. Kayıtlı diğer tercihler korunur. Kişisel kart sırası için sunucu yalnızca dört geçerli kartın tekrarsız bir listesini kabul eder.

V4.1 geri alınırsa önceki V4 dağıtımı `dpl_96LMoTrbyfJzgycM9dMxtw2Xdg3B` ve arşivi `.private.local/archive/v4-20261222-axis/` kullanılır. Bu sürümde yeni temalar ve kart sırası görünmez. Özel verilerin üzerine yazmaya gerek yoktur.

## Üretim düzeni

- Canlı uygulama Tailscale gerektirmez. Google istemcisi **HarcamaTakip v4 Web** için izinli üretim kaynağı `https://butce.ustunfatih.com`. Google’ın doğruladığı üç adresten biriyle giriş gerekir. Hatırlanan oturum her başarılı oturum denetiminde 365 güne uzatılır. Çerezleri silmek yeni giriş gerektirir.
- [Yayın betiği](./cloud/release.mjs) V4 web ekranlarını paketler. Çevrimdışı örnek HTML’yi doğrudan yayınlama. Canlı giriş ve harcamalar `/api/harcama-v4/` altında çalışır. Mobil uygulamanın mevcut servisleri, rapor yolları ve zamanlamaları kaynak arşivinden ayrı pakete dahil edilir. Eski hizmet çalışanı yalnız HarcamaTakip’in eski önbelleklerini temizledikten sonra kaydını kaldırır.
- [Sunucu](./cloud/handler.mjs) Vercel Node 24 üzerinde çalışır. Özel Blob bağlantısı ve sabit oturum anahtarı gerekir. Şifreli kayıtlar `ht4/` alanında tutulur. Mevcut sürümde `HT4_SESSION_SECRET` varsa bu, yoksa `SESSION_SECRET` kullanılır. Bu değeri değiştirmeden önce şifreli veriler için taşıma planı hazırla. Yeni anahtarla eski veriler okunamaz.
- [Oturumlar](./cloud/account.mjs) ve aile aktarımı ayrı kayıtlar kullanır. Eşzamanlı kayıtlar koşullu yazılır. V4’ün kişisel tercihleri ve Google oturumları V3’ten ve yerel önizlemeden bağımsızdır.
- Google adresleri ve YNAB kayıtları kurulum paketine eklenmez. Mac’teki imzalama anahtarı, sahiplik izinleri ve Google adres listesi `.private.local` ve `.env.local` içinde korunur. Bu klasörleri, LaunchAgent kurulumunu ve yerel arşivleri paylaşma.

## Mac mini ve YNAB

Halka grafik için `cat` alanı özet grubunu, `category` YNAB adını taşır. Bölünmüş işlemlerin doğrulanmış payları `parts` içindedir. Eski biçimdeki kayıtlar ilk eşitlemede tüm dönem için yeniden okunur. Saatlik aktarımda yalnız güncellenen dönem alınır. Halka grafik gerçek kategorileri ayrı ayrı gösterir. İşlem sayısına her kayıt bir kez dahil edilir. Kategori dağılımında bir işlem birden fazla kategoriye katkı verebilir. Alt tutarların toplamı dilim tutarına eşit olmalıdır.

[Bütçe ve hesaplar](https://butce.ustunfatih.com/#settings) seçimi tüm aile için geçerlidir. Fatih değiştirebilir. Sunucu bu seçimi şifreli oturum kaydında saklar ve her istekte harcamaları ve taksitleri süzer. Başlangıçta yalnız 🇹🇷 Bütçe içindeki 🟩 Bonus kredi kartı kullanılır. Eşleşme kaybolursa aileye tüm hesaplar açılmaz. Fatih geçerli bir hesap seçerek görünümü yeniler.

İkinci bütçenin kimliği yalnız yerel ve kurulu V4 ayarlarında `HT4_YNAB_SECONDARY_PLAN` olarak tanımlanır. Birincil bütçe TRY, ikinci bütçe QAR olmalıdır. Hesap kimlikleri değişirse aktarım geçmişi yeniden okur. YNAB işlem satırları yalnız hesap adını taşıdığından, kapalı hesaplarla bile çakışan adlar listelenmez.

İki bütçeli aktarım yalnız `sourceVersion: 2` sunucusuyla çalışır. `/api/harcama-v4/ready` yanıtında `catalogReady: true` beklenir. Eski V4 kaydı `family-v1.bin` olarak korunur. Yeni kayıt `family-v2.bin` içindedir. Önceki V4 sürümüne dönülürse o sürüm yalnız eski kaydı görür ve hesap filtresi uygulamaz. Yeni aktarım hizmeti önceki sunucuya bütçeleri göndermez.

Kullanıcı oturumu açılınca ve ardından her 30 saniyede bir `com.ustunfatih.harcamatakip-v4.sync` çalışır. Aktarım için macOS oturumu açık, Codex’in YNAB MCP yetkisi geçerli ve ağ bağlantısı kullanılabilir olmalı. Site son başarılı kaydı Mac çevrimdışıyken de sunar. Her üç üye de özette veya Ayarlar → YNAB üzerinden yeni aktarım isteyebilir. Mac her kontrolde imzalı bir istekle yalnız özel görev kaydını sorgular. Kesintisiz çalışmada günde yaklaşık 2.880 sunucu çağrısı ve Blob okuması oluşur. MCP yalnız yeni istek varsa veya son başarılı yayından bir saat geçtiyse çalışır. Bekleyen istekler beş dakika geçerlidir. Aynı anda gelenler birleştirilir. Başarı için istek kimliğini taşıyan imzalı, daha yeni bir aktarım gerekir.

Çalışma dizini `~/Library/Application Support/HarcamaTakip-v4`. Proje dalı değişse de bu özel kopya çalışır. LaunchAgent, Google oturumlarına ihtiyaç duymadan salt okunur MCP üzerinden giderleri ve planlı ödemeleri okur. Başarılı aktarımı sıkıştırıp imzalayarak canlı sunucuya gönderir. Sunucu imzayı, zamanı ve kayıt sırasını kontrol eder. Kullanıcı tercihleri ve yerel oturumlar bu aktarımın dışında kalır.

Son çalışmayı incelemek için aşağıdaki komutlar kişisel verileri yazdırmaz.

```sh
launchctl print "gui/$(id -u)/com.ustunfatih.harcamatakip-v4.sync" | grep -E 'last exit code|runs =|run interval'
cd "$HOME/Library/Application Support/HarcamaTakip-v4"
cat .private.local/sync.txt .private.local/publish.txt
```

Her iki dosyada da aynı çalışmaya ait güncel zaman ve `ok` ara. Gerektiğinde beklemeden yenilemek için kurulu aktarım dizininde servis boşta iken `node cloud/refresh.mjs --force` çalıştır. Geçmiş dönem değişiklikleri için kurulu aktarım dizininde `node sync.mjs --full && node cloud/publish.mjs` kullan. İlk kurulum betiği mevcut servisin üzerine yazmaz.

## Yeni yayın

1. V4 klasöründe `npm test` ve `../../node_modules/.bin/tsc -p tsconfig.json --noUnusedLocals --noUnusedParameters` çalıştır. `.private.local/publisher.pem` mevcut Mac kurulumu ile eşleşmeli. Bu özel anahtarı kaybetmek yeni bir eşleştirme gerektirir.
2. `npm run release` komutunun yazdırdığı klasörün içeriğini incele. Vercel’e yalnız bu klasörün içeriğini gönder. Çalışma alanı, üst klasörü ve arşiv dizini yüklemeye dahil edilmez.
3. Aynı projede önizleme oluştur ve `/api/harcama-v4/ready` yanıtını kontrol et. Ana sayfa `data-live="cloud"` taşır. Yetkisiz harcama okuma talebi 401 dönmeli. Üretim adresine aynı dosyaları yayınla. Google girişini, yenileme sonrası oturumu, taksitleri, analizleri ve saatlik aktarımın son durumunu kontrol et.
4. V4 kaynak ve yayın arşivinin yanında sürüm kimliğini sakla. V4 özel ayarlarını ve saklı anahtarları yayın paketinden ayrı yedekle.

## V3’e geri dönüş

1. Arşiv klasöründe `shasum -a 256 -c SHA256SUMS` çalıştır. `HarcamaTakip-v3.zip` canlı V3 kaynaklarını, `v3.bundle` Git geçmişini, `local-web-changes.patch` kaydedilmemiş yerel web düzenlemelerini içerir.
2. Vercel’de **harcama-takip → Deployments** sayfasından yukarıdaki V3 dağıtımı için **Instant Rollback** kullan. Adresin o dağıtıma geçtiğini, giriş sayfasını ve mobil servisleri doğrula. Dağıtım saklama süresi dolmuşsa V3 arşivini ayrı klasörde açıp aynı projeye yeniden dağıt. Canlı V3’ü oluştururken yerel düzenleme yamasını uygulama.
3. V3 kullanılmaya devam edecekse `launchctl bootout "gui/$(id -u)/com.ustunfatih.harcamatakip-v4.sync"` komutuyla V4 aktarımını durdur. V4 özel deposunu, imzalama anahtarını ve Google istemcisini sakla. V4’e dönünce `launchctl bootstrap "gui/$(id -u)" "$HOME/Library/LaunchAgents/com.ustunfatih.harcamatakip-v4.sync.plist"` ile tekrar etkinleştir.


## 25 Aralık 2026: iki ondalık (canlı)

- Canlı dağıtım: `dpl_HiEBTd4sqx44Wpg56mNAmx51GudR` (UI `v4-90dfccc2dadecced43.js`). Önceki V4.1: `dpl_HHHPFUZuBtpVpA8YH6bJrHccXuNG`.
- Alan adı `vercel alias set` ile atandı; otomatik atama kapalı tutuldu, böylece main dalı V4 üzerine yazmaz. `vercel promote` kullanma, otomatik atamayı açar.
- Güncel kaynak GitHub'daki `V4-dev` dalıdır (`apps/harcama-v4`). `main` dalı V3'tür; V4'ü oraya birleştirmeden önce Vercel yayın ayarını kontrol et.
- Başka bir bilgisayarda: `git clone -b V4-dev`, sonra kökte ve `apps/harcama-v4` içinde `npm ci`, ardından `npm test`.
- Yayın için `publisher.pem` dosyasını `~/Library/Application Support/HarcamaTakip-v4/.private.local/` içinden geçici kopyala, sonra sil.
