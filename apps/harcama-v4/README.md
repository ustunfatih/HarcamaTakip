# HarcamaTakip 4

[Canlı V4](https://butce.ustunfatih.com/) · [Yayın ve geri dönüş](./PRODUCTION.md) · [Yerel uygulama](http://localhost:5173/) · [Bağımsız örnek](./preview/index.html) · [Tasarım sistemi](./DESIGN-SYSTEM.md)

## Canlı sürüm, yerel önizleme ve örnek

Canlı adrese Tailscale olmadan erişilir. Google ile girişte Fatih için aile raporu, Şengül ve Barış için kendi raporları açılır. Kişi menüsünden **Tüm aile** seçilebilir. Veriler Mac mini açıkken saat başı YNAB MCP üzerinden yenilenir. Mac çevrimdışıyken son başarılı aktarım görünür. Yerel oturumlar ve kişisel ayarlar canlı adresin oturumlarından ayrıdır.

Yerel sunucu üç aile üyesinin Google ile oturum açmasını sağlar. Raporlar, bu Mac’te yetkilendirilmiş Codex bağlantısının YNAB MCP üzerinden okuduğu etkin bütçeden gelir. Google ve YNAB izinleri birbirinden bağımsızdır. Aile üyelerinin YNAB hesabı açması gerekmez.

`preview/index.html` tek başına açıldığında yalnız kurgusal 19 Aralık 2026 örneğini gösterir. Bu dosyada profil seçimi, harcama ekleme ve yerel düzenleme denemeleri yapılabilir. YNAB bütçe ve hesap seçimi için oturum açılmış sunucu gerekir. Örnek yerel depolama kullanır. Kişisel verileri bu örneğe girmeyin. Dosyayı statik olarak yayınlamak Google girişini etkinleştirmez.

## Yerel çalıştırma

Node 26, repo kökündeki arayüz bağımlılıkları ve v4 klasöründeki `jose` paketi gerekir. Aşağıdaki komutlar depo kökünden çalıştırılır.

```sh
cd apps/harcama-v4
npm ci --ignore-scripts
npm run build
npm start
```

Sonraki açılışlarda `npm --prefix apps/harcama-v4 start` yeterli. Tarayıcıda [localhost:5173](http://localhost:5173/) adresini aç. Sunucu yalnız bu bilgisayarda dinler. Arayüzü değiştirdiğinde yeniden derle ve sunucuyu yeniden başlat. Mevcut v3 çalışma alanı ve yayın ayarları kullanılmaya devam edebilir. Aynı anda aynı bağlantı noktasını iki sunucu kullanamaz.

## Yerel önizlemeye telefondan ve diğer cihazlardan erişim

Mac mini’deki `localhost` bağlantısı sadece Mac mini üzerinde çalışır. Diğer cihazda Tailscale’i aç ve aynı özel ağda `https://<Mac-in-MagicDNS-adı>:45173/` adresine git. Cihaza özgü tam adresi sunucu açılışında veya `HT4_TAILNET_ORIGIN` satırında bulabilirsin. Yeni adreste ilk kez Google hesabını seç. İki adres aynı aile raporunu kullanır, oturumları ayrıdır. MCP aktarımını başlatma yetkisi Mac’teki yerel görünümde kalır.

Sunucu `HT4_TAILNET_ORIGIN` tanımlanınca yalnızca `127.0.0.1:15173` üzerinde ek bir dinleyici açar. Bu değer HTTPS olmalı, portu içermeli ve sonunda eğik çizgi bulunmamalı. Aynı değeri Google’da v4 istemcisinin JavaScript adreslerine ekle. [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve) yönlendirmesi bu Mac’te tanımlı. Durumu `tailscale serve status` ile kontrol edebilirsin. Yeniden kurulacaksa 45173 portunun boş olduğundan emin ol ve `tailscale serve --bg --https=45173 http://127.0.0.1:15173` çalıştır. Yalnızca bu yönlendirmeyi kapatmak için `tailscale serve --https=45173 off` kullan. Mac ve v4 süreci erişim boyunca açık kalmalı.

## Google ayarları

[Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients) altında v4 için bir **Web application** istemcisi seç. **Authorized JavaScript origins** listesine tam olarak `http://localhost:5173` ekle. HTTP, ad ve port aynı olmalı. Bu sürümde Google Identity Services açılır penceresi kullanıldığı için yönlendirme URL’si veya istemci sırrı gerekmez. [Google kurulum kılavuzu](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) ve [kimlik doğrulama](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token) ayrıntıları.

Yerel istemcinin adı **HarcamaTakip v4 Web**. Yetkili JavaScript adresleri `http://localhost` ve `http://localhost:5173`. İstemciyi ve aile eşleşmelerini yalnız `apps/harcama-v4/.env.local` içinde tanımla. v4, kökteki v3 Google ayarlarını okumaz. Uygulama ortam değişkenleri yerel dosyalardan önceliklidir. Aşağıdaki adresler yer tutucudur. Dosyayı depoya ekleme.

```dotenv
HT4_ORIGIN=http://localhost:5173
HT4_GOOGLE_CLIENT_ID=web-istemcisi.apps.googleusercontent.com
HT4_GOOGLE_ALLOWED_EMAILS=hesap1@gmail.com,hesap2@gmail.com,hesap3@gmail.com
HT4_FATIH=hesap1@gmail.com
HT4_SENGUL=hesap2@gmail.com
HT4_BARIS=hesap3@gmail.com
```

Üç farklı Gmail adresinin tamamı izin listesinde olmalı. Ayarlar eksikse veri erişimi kapalı kalır. Google düğmesi görünüp giriş başarısız oluyorsa yetkili JavaScript adresini ve istemciyi kontrol et. Giriş ekranını uzun süre açık bıraktıysan yeni bir doğrulama isteği için sayfayı yenile.

| Profil | YNAB rengi | Görüntüleme |
| --- | --- | --- |
| Fatih | Mavi veya yeşil | Kendi raporu ve tüm aile |
| Şengül | Mor | Kendi raporu ve tüm aile |
| Barış | Turuncu | Kendi raporu ve tüm aile |

Kişi menüsünden **Tüm aile** veya başka bir üye seçilebilir. Oturum sahibi değişmez. Görünüm, limit, ekstre günü ve elle oluşturduğun taksit planları hesabına özeldir. Limitler başlangıçta boştur. Aile bütçesi üç limit de girilince görünür.

## Satıcı logoları

[Marka kataloğu](./merchant.ts) ve [görsel kaynakları](./assets/BRANDS.md) uygulama paketinde tutulur. Özet, işlem ve taksit ekranları aynı simgeyi kullanır. Eşleştirme tarayıcıda yapılır. Eşleşme olmadığında kategori simgesi görünür. Marka eklemek için görseli `assets/brands` klasörüne koy, kaynağı ve katalog kaydını ekle, ad varyantlarını `merchant.test.mjs` ile doğrula. İşlem dökümlerini, kişi ve hesap bilgilerini kataloğa ekleme.

## YNAB MCP

[YNAB’ın desteklediği Codex bağlantısı](https://support.ynab.com/en_us/mcp-S1wvNaXAMe) bu Mac’te kurulu ve yetkilendirilmiş olmalı. `codex app-server` ile yapılan okuma yerel Codex CLI protokolüne bağlıdır. Test edilen sürüm 0.179.0. Bir model sohbeti başlatılmaz. YNAB parolası, API anahtarı veya OAuth belirteci uygulamaya kopyalanmaz.

**Ayarlar → Bütçe ve hesaplar** altında varsayılan seçim 🇹🇷 Bütçe ve yalnız 🟩 Bonus kredi kartıdır. Fatih bir bütçe ve en az bir açık hesap seçip **Tüm aileye uygula** düğmesiyle kaydeder. Diğer üyeler etkin seçimi görebilir. Açık sayfalar yeniden öne geldiğinde veya beş dakikalık oturum kontrolünde güncellenir. **Varsayılana dön** seçeneğinden sonra değişikliği uygula.

Aile renkleri ve hesap seçimi birlikte uygulanır. YNAB harcamaları, karşılaştırmalar ve taksitler aynı hesaplardan gelir. Elle eklenen taksitler kişisel kalır. Hesap alanı eklenmeden önceki kişisel planlar varsayılan kartla görünür. TL ve QAR bütçelerinin limitleri, ekstre günleri, hedefleri ve taksitleri ayrıdır. Döviz çevrimi yapılmaz.

Aylık özette günlük ve birikimli grafikler ayın sonuna kadar uzanır. Birikimli mavi çizgi ve dolgu bugünde biter. Kesik çizgi geçen ayın tamamını, farklar iki ayın karşılık gelen günlerini gösterir. Önce tutar farkı, ardından yüzde gelir. Dar kartlarda ₺/% veya QAR/% ile birimi değiştirebilirsin. **Ayarlar → Görünüm** altında Allo dahil beş yazı tipi bulunur.

Uygulama beş okuma aracını kullanır.

| Araç | Görevi |
| --- | --- |
| `list_plans` | Yapılandırılan bütçelerin kimliğini ve para birimini doğrular. |
| `list_accounts` | Hesap adı çakışmalarını denetler ve açık hesapları listeler. Bakiyeleri kaydetmez. |
| `list_transactions` | Gerçekleşen harcamaları tarih aralıklarıyla getirir. |
| `list_current_month` | Bölünmüş işlemler için kategori kimliklerini bulur. Kategori bazında işlem sorgusu yaparak payları ana kayıtla eşleştirir. |
| `list_scheduled_transactions` | Her yenilemede planlı kayıtların tamamını okur. Bugün ve sonrasına ait taksitleri ayırır. |

- Bağlı ChatGPT hesabı için `HT4_YNAB_LINK` değerini v4’ün yerel dosyasında tut. Bu değer yoksa yalnız Codex’te ayrıca kayıtlı `ynab` adlı MCP sunucusu seçilir. Bağlantı hatasında başka hesaba geçilmez.
- `HT4_YNAB_PLAN` belirtilmediyse mevcut aile raporunun plan kimliği okunur. Bu kimlikteki plan TRY olmalıdır. İkinci bütçe yalnız yerel `HT4_YNAB_SECONDARY_PLAN` ile belirlenen QAR planıdır.
- İlk aktarım önceki yılın başından bugüne kadar giderleri alır. Sonrakiler son aktarımın bulunduğu ayın başından itibaren yeniler. Geçmiş aylarda düzeltme veya silme yaptıysan tam yenileme çalıştır.
- Gerçekleşen harcamalarda renk eşleştirmesi olmayan kayıtlar, gelirler ve transferler dışarıda kalır. Halka grafikte her kategori özgün adı, yüzdesi ve toplamıyla gösterilir. Beş satırdan fazlasını kart içinde kaydırabilirsin. **Tümü** seçili kişi ve dönem için özgün kategorileri açar. Bölünmüş işlem bir kez sayılır. Kategoriye göre süzüldüğünde yalnız ilgili pay toplanır. Paylar kuruşuna kadar doğrulanamıyorsa ana tutar **Bölünmüş işlem** olarak korunur.
- **Ayarlar → YNAB** son aktarım zamanını gösterir. Canlı sitede üç aile üyesi de buradan veya özette tema düğmesinin yanındaki **YNAB’dan yenile** simgesinden yeni aktarım isteyebilir. Mac mini aynı anda gelen istekleri birleştirir. Yerel önizlemede yalnız Fatih localhost üzerinden aktarım başlatabilir. Yeni veri hatasız alındığında yerel kayıt tek seferde yenilenir.

```sh
npm --prefix apps/harcama-v4 run sync
npm --prefix apps/harcama-v4 run sync -- --full
```

### Taksitler

**Taksitler** ekranında 6 veya 12 aylık takvimi seç. Bir aya dokunduğunda ödeme günlerini, bir plana dokunduğunda takvimin dışına taşanlar dahil tüm bekleyen ödemeleri görürsün. **YNAB** etiketli planları YNAB’da düzenleyebilirsin. Elle eklediğin planı uygulamadan kaldırabilirsin. Aynı planı iki yerde oluşturma.

- Planlı bir hesap çıkışının aile rengi ve açık bir taksit işareti olmalı. Notta tek başına ya da `|` ile ayrılmış bir bölümde `7/12` gibi bir işaret kullan. `Toplam 12 taksit, kalan 3` örneğinde sıradaki ödeme 10/12’dir. Kalan sayısına o ödeme de dahildir.
- Taksit olarak işaretlenmiş planlı kredi veya kart transferinin yalnız çıkış tarafı ödeme takvimine girer. Sıradan transferler ve hesaba giren tutarlar dahil edilmez. Uygulama YNAB notunu yalnızca taksit sırasını ve toplamını okumak için işler. Not metni ve transferin hedef hesap bilgisi saklanmaz.
- Uygulama aynı alışverişin ardışık ödeme kayıtlarını bir araya getirir. Kalan taksit sayısı sıradaki ödemenin notundan hesaplanır. Örneğin üç taksit kaldıysa ve YNAB’dan tek tarih geldiyse üç taksit kaldığını görürsün. Takvim ve toplam yalnızca o tarihli ödemeyi kapsar.
- YNAB taksitleri bugün dahil, elle oluşturulan planlar yarından itibaren gösterilir. Bekleyen tutarlar günlük pay hesabında ayrılır. Geçmiş harcamalar yalnızca gerçekleşmiş YNAB işlemlerinden gelir.

## Analiz ve ayın hikâyesi

**Analiz** ekranındaki dokuz grafikten birini seçip **Özette öne al** ile sabitleyebilirsin. **Sabitlemeyi kaldır** varsayılan harcama eğrisini geri getirir.

| Grafik | Nasıl kullanılır? |
| --- | --- |
| Günlük akış | Seçtiğin dönemin son 21 gününde harcamaları günlük bütçeyle veya ortalamayla karşılaştır. Bir günü seçip alttaki satırdan işlemlerini aç. |
| Aile yarışı | Seçili dönemde üç kişinin biriken harcamalarını oynat, duraklat veya kaydırıcıyla bir güne git. Kişisel görünümde de tüm aileyi gösterir. |
| Tahmin konisi | Hesaplama gününü değiştirip dönem sonu tahminini ve olası aralığı incele. Bütçe çizgisini açıp kapatabilirsin. Gerçek tutar aralığın dışında kalabilir. |
| Akıllı karşılaştırma | Önceki döneme kıyasla en az %15 artan veya azalan kategorileri ve yenileri gör. Önce tutar farkını, sonra yüzdeyi gör. Filtreyi kapatarak diğer kategorileri aç. |

**Analiz** sayfasının üstündeki **Ayın hikâyesi** şeridinde bir kartı seç veya **Baştan izle** düğmesine bas. Alt bağlantı ilgili işlemleri, bütçeyi veya taksitleri açar.

- İlerlemek için sağa dokun, sola veya yukarı kaydır. Geri dönmek için sola dokun, sağa veya aşağı kaydır. İlk kartta aşağı kaydırmak hikâyeyi kapatır.
- Basılı tuttuğunda hikâye durur. Klavyede yön tuşlarıyla gez, oynatıcı odaktayken boşlukla duraklat ve Escape ile kapat.

## Oturum ve veri saklama

Google imzası, veren taraf, hedef istemci, süre, tek kullanımlık doğrulama değeri ve doğrulanmış e-posta sunucuda denetlenir. İlk girişte Google kullanıcı kimliği hesaba bağlanır. Google kimlik belirteci saklanmaz. Uygulama oturumu rastgele bir HttpOnly çereziyle izlenir. Sunucuda yalnız oturum anahtarının özeti tutulur. **Bu cihazı hatırla** açıkken oturum kontrolünde 365 günlük süre yenilenir. Kapalıyken tarayıcı oturumuyla sınırlıdır ve en fazla 12 saat sürer. Çıkış, çerezin silinmesi, hesabın devre dışı kalması veya tarayıcı politikası yeniden giriş gerektirebilir.

`.private.local/.env.ledger.local` yerel SQLite dosyasıdır. Aile hesapları, ayarlar, oturum özetleri, ayıklanmış harcamalar ve taksit planları içerir. Git ve önizleme paketi dışında tutulur. Dosya yalnız yerel kullanıcıya açıktır. Uygulama ayrıca disk şifrelemesi yapmaz. Proje klasörünü paylaşırken bu dizini ve `.env.local` dosyasını paylaşma. Herkese açık bir yayın için yetkili HTTPS alanı, kalıcı sunucu depolaması ve yerel MCP aktarımının ayrı çalıştırılması gerekir.

## Kontrol

```sh
npm --prefix apps/harcama-v4 test
./node_modules/.bin/tsc --project apps/harcama-v4/tsconfig.json --noUnusedLocals --noUnusedParameters
```

Testler geçici imza anahtarları, örnek MCP yanıtları ve bellekteki bir veritabanıyla çalışır. Gerçek Google hesabının izin adımı için tarayıcıda hesap sahibinin girişi gerekir.
