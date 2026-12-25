# HarcamaTakip 4.1 · Tasarım sistemi

**Bir aile üyesi ilk bakışta ne kadar harcandığını, ne kadar kaldığını ve bugün için ne kadar ayırabileceğini görebilmeli.** Her tutardan onu oluşturan işlemlere veya hesabın açıklamasına ulaşabilmeli.

Bu kılavuz mobil web ve masaüstü arayüzünü kapsar. Yerel sunucuda Google hesabıyla giriş yapılır. YNAB MCP üzerinden alınan harcamalar ve taksit planları salt okunur. Bağımsız HTML örneğinde tarih **19 Aralık 2026** olarak sabittir.

## 1. Ekranı kurarken

[Finance Mobile koleksiyonundan](https://www.cosmos.so/ustun/finance-mobile) büyük tutarları, kısa grafik açıklamalarını ve bir yüzeyde tek bir odak kullanma fikrini aldık. Kobalt bunları açık bir zemin ve güçlü bir bütçe kartıyla yorumlar. Diğer temalar aynı bilgi sırasını korur.

1. **Bağlamı göster.** Kişi ve dönem birlikte okunur. “Ailem” üç kişinin toplamıdır. Giriş yapan kişi ile raporda seçili kişi ayrı tutulur.
2. **Önce yanıtı ver.** “Toplam harcama” başlığından sonra tutarı, önceki döneme göre farkı ve grafiği yerleştir. Ayrıntılı hesabı bilgi düğmesiyle aç.
3. **Bir sonraki adımı adlandır.** “Bütçeye git”, “Filtreleri temizle” ve “Harcamayı kaydet” eylemin sonucunu söyler. “Bu seçimde harcama yok” metnine “Dönemi değiştir” seçeneğini ekle.
4. **Yargılamadan açıkla.** “Hedef ₺300 aşıldı” gibi ölçülebilir bir sonuç kullan. Oyun dili ve Misket’in tepkileri tahmin oyununda kalır.

## 2. Renk ve yüzeyler

[theme.css](./theme.css) içindeki `.frame` temel değerleri taşır. Temanın değişkenleri bunların üzerine yazılır. [ui.tsx](./ui.tsx) içindeki `themes[].stops` yalnızca tema seçicisindeki renk örnekleridir.

| Tema ve kimlik | Zemin `--bg` | Kart `--card` | Yazı `--ink` | Eylem `--accent` | Grafik `--chart` | Kart köşesi |
|---|---|---|---|---|---|---:|
| Kobalt · `sky` | #F3F6FC | #FFFFFF | #121F39 | #2257ED | #3267FF | 21 px |
| Grafit · `ink` | #131516 | #202324 | #F7F8F8 | #BBF46F | #B8F56B | 21 px |
| Lagün · `lagoon` | #DCEEFD | #F6FBFF9E | #0E2045 | #184AC8 | #155AFF | 25 px |
| Kutup · `night` | #080D24 | #0E1D38BF | #F2F7FF | #81E7FF | #70EDE9 | 25 px |
| Pudra · `powder` | #FFF7FA | #FFFFFF | #3C2031 | #A33160 | #CA477E | 24 px |
| Porselen · `porcelain` | #F7F7F2 | #FFFFFF | #142725 | #105F51 | #147B66 | 19 px |
| Mercan · `pop` | #FFF4ED | #FFFFFF | #291610 | #C23816 | #EF512D | 21 px |

İlk açılışta Pudra kullanılır. Kayıtlı Orman tercihi Pudra olarak görünür. Diğer tema ve font seçimleri korunur. Özetin kalan bütçe kartındaki kumbara 6,4 saniyelik bir döngüde hareket eder. Kart ekran dışında kaldığında, sekme gizlendiğinde veya bir pencere açıldığında durur. Hareket azaltma açıkken sabit görünür.

### Rengin görevi

| Değişken | Kobalt değeri | Nerede kullanılır |
|---|---|---|
| `--muted` | #566781 | Tarih, açıklama, ikincil tutar |
| `--soft` · `--line` | #F2F4F8 · #E6EAF0 | Giriş alanı, boş çubuk, satır ayracı |
| `--tint` · `--on-accent` | #EAF0FF · #FFFFFF | Vurgulu açık alan ve dolu düğmenin yazısı |
| `--green` · `--red` | #078053 · #BC3937 | Ödendi, aşım, hata veya silme gibi durumlar |
| `--prev` | #A8B5CF | Karşılaştırma serisi |
| `--hero-a` · `--hero-b` · `--hero-c` | #153DBD · #2857F7 · #87C5FF | Kalan bütçe kartının geçişi. Metin `--hero-ink` rengini alır |

**Sıralama değişse de kategori rengini koru.** [model.ts](./model.ts) içindeki `cats` dizisi renk ve simgeyi eşler. Harcamaya göre sıralama değişse bile “Market” her zaman `--c0` kullanır.

| Kategori | Market | Yeme içme | Alışveriş | Ulaşım | Ev ve faturalar | Diğer |
|---|---|---|---|---|---|---|
| Değişken | `--c0` | `--c1` | `--c2` | `--c3` | `--c4` | `--c5` |
| Kobalt | #356BFF | #A287FA | #FFA038 | #29C5AF | #FB708B | #79C4F9 |

### Liquid Glass

Lagün ve Kutup, renkli bir arka planı (`--wall`), yarı saydam kartları ve ışık alan kenarları birlikte kullanır. Grafit ile Kutup koyu renk temelini paylaşır. Bir tema eklerken koyu görünüm ve cam görünüm kararlarını ayrı ver.

- `Card`, cam etkinse [GlassCard](../../components/vendor/onemorethink/glass-card.tsx) kullanır. Optik katmandaki bulanıklık 18 px, renk yoğunluğu Lagün’de 0,60 ve Kutup’ta 0,65’tir.
- WebGL2 kullanılamadığında CSS katmanı `--card`, `--edge`, `--shadow` ve `--backdrop` ile yüzeyi oluşturur. Camda `--backdrop` değeri `blur(24px) saturate(145%)` olur. Aynı karttaki satırları ince bir ayraçla böl.
- Saydamlığı azaltma veya yüksek kontrast isteğinde opak `--solid` yüzeyi kullan. Desenli zemin ve kart bulanıklığı kaldırılır. Yüksek kontrastta ikincil metin ana yazı rengini alır. Kontrolü arka planın en açık ve en koyu noktalarında yap.

## 3. Tipografi ve yerleşim

[fonts.css](./fonts.css) yerel WOFF2 dosyalarını Latin ve genişletilmiş Latin karakterleriyle yükler. Varsayılan yazı tipi **Sora**. **Onest** 400–700 aralığını kullanır. **Manrope** ve **Bricolage Grotesque** 400–800, **Sora** 300–800 ve **Allo** 100–900 aralığını destekler. Bir görünümde tek aile seç. Türkçe karakterleri “Şengül, İŞLEM, Çığ, ₺1.250,50” ile kontrol et.

| Rol | Geniş görünüm | 700 px ve altı | Ağırlık ve aralık |
|---|---:|---:|---|
| Sayfa başlığı | 2,28 em | 1,72 em (sayfa), 1,82 em (içerik) | 650 · −0,052 em |
| Kart başlığı | 1,34 em | 1,19 em | 650 · −0,035 em |
| Grup başlığı | 1,14 em | 1,14 em | 650 · −0,025 em |
| Gövde | 15 px | 15 px | 480 · −0,016 em |
| Yardımcı metin | 13 px | 13 px | 450 · −0,006 em |
| Form değeri | 16 px | 16 px | 500 |

Başlık satır yüksekliği 1,18, gövde 1,4 ve paragraf 1,55’tir. Büyük yazı tercihi temel boyutu 17 px yapar. Satırların tutarlarını sağa hizala. Karşılaştırma listelerinde eş genişlikli rakamlar için `font-variant-numeric: tabular-nums` kullan.

Özetin ana harcama tutarı 3,18 em ve 675 ağırlığındadır. Kartın içerik genişliği 440 px ve altına indiğinde 2,53 em’e düşer. Kuruşları ana rakamların %64’ü boyutunda göster. Böylece “₺35.284,64” tek satırda okunur.

### Uygulama genişliğine göre düzen

Tarayıcı içinde telefon görünümü de açılabildiği için yerleşimi `@container app` ile uygulamanın kullanılabilir genişliğine bağla. [base.css](./base.css) içindeki değerler aşağıdadır.

| Genişlik | Kart içi `--pad` | Kartlar arası `--gap` | Davranış |
|---|---:|---:|---|
| 1050 px üstü | 27 px | 22 px | Temanın köşeleri korunur |
| 701–1050 px | 21 px | 16 px | Kartların iç boşlukları azalır |
| 371–700 px | 18 px | 14 px | Köşeler 22 px, pencere alttan açılır |
| 370 px ve altı | 15 px | 12 px | Dar görünümde tutar ve eylemleri alt satıra al |

[Özet](./insights.css) iki sütun kullanır. Harcama grafiğine 1,43 pay, bütçe kartına 1 pay ayrılır. 1000 px ve altında grafiğin payı 1,23’e düşer. 850 px ve altında düzen tek sütuna geçer ve günlük payı içeren bütçe kartı en üste gelir.

İşlemlerde 1000 px ve altında filtreler düğmeden açılır. 790 px ve altında kategori işletme adının altına taşınır. Bütçe ve Taksitler 850 px, oyun 840 px ve altında tek sütuna geçer.

### Gezinme ve açılış

Masaüstünde [üst çubuk](./shell.css) 78 px yüksekliğindedir. İçeriğin genişliği en fazla 1240 px olur. 850 px ve altında beş ana sekme alt çubuğa taşınır. 729 px ve altındaki özette başlık ekran okuyucuda kalır ve kişi ile dönem doğrudan markanın altında görünür. Masaüstündeki telefon düğmesi 402 px genişliğinde etkileşimli bir önizleme açar. İçerik ve süzgeçler görünüm değiştirirken korunur.

| Giriş noktası | Ekranlar |
|---|---|
| Özet | Kalan bütçe, günlük payın hesabı, önceki ay kıyası, kategori ve kişi ayrıntıları, yaklaşan ödemeler |
| İşlemler | Arama, filtreler ve detay. Çevrimdışı örnekte elle ekleme, düzenleme ve silme onayı |
| Bütçe ve Taksitler | Kişisel limit, kategori hedefi, ekstre kesimi, ödeme ayı, plan oluşturma ve taksit dökümü |
| Analiz | Ayın hikâyesi, dokuz grafik, filtrelenmiş işlemlere geçiş ve özette öne alma |
| Profil | Avatar, ayarlar, tahmin oyunu, görünüm, tüm ekranlar, tasarım sistemi, Google ile giriş |
| Ayarlar | YNAB yenileme ve bağlantı hatası, aile erişimi, cihazı hatırlama, ses, oyun sözü, açılış, örneği sıfırlama |

Markanın çubukları 90 ms arayla belirir. Son noktayı madeni para gibi döndür. 1,15 saniyelik açılış bir dokunuşla geçilebilir. Azaltılmış harekette otomatik açılışı atla.

## 4. Bileşenlerle ekran oluşturma

| Bileşen | Kullanım ve davranış |
|---|---|
| `Brand`, `Mark`, `Pig` | Üç çubuklu imza markayı tanıtır. Cam kumbara bütçe kartını ayırt etmeye yarar. Tutarı her zaman metinle ver. |
| `Avatar`, `Group`, `Merchant` | Winkfold Blocks yüzleri kişiyi, işletme işareti satıcıyı gösterir. Tanınmayan işletmede kategori simgesi kullanılır. Erişilebilir ada kişi veya işletme adını ekle. |
| `Card` | Başlık, tek ana yanıt, grafik ya da satırlar ve gerekirse ayrıntı bağlantısı. İçerik için `.stack` 16 px, `.row` ve `.between` 10 px boşluk bırakır. |
| `Seg` | Birbirini dışlayan kısa seçenekler. `label` grubu tanımlar, seçili düğme `aria-pressed` taşır. |
| `Choice`, `Switch` | Seçimde onay işareti, alt sayfaya geçişte ok, açık veya kapalı tercihte `role="switch"` kullan. Satır en az 52 px yüksekliğindedir. |
| `.btn`, `.iconbtn`, `.link` | Birincil eylemi `.primary`, silmeyi `.danger` ile belirt. Düğme en az 44 px, simge düğmesi 40 px ve bağlantı en az 32 px yüksekliğindedir. Simge düğmesine erişilebilir ad ver. |
| `.field` | Kalıcı etiket, en az 46 px yüksekliğinde alan ve gerekirse düzeltme önerisi. Hata metnini `role="alert"` ile duyur. |
| `Modal` | Geniş ekranda en çok 468 px genişliğinde ortalanır. Telefonda tam genişlikte, en çok %94 yükseklikte açılır. Geri bir adım döner, kapat akışı sonlandırır. |
| `StoryStrip`, `StoryPlayer` | Analiz sayfasının başında hikâye kartlarını göster. Oynatıcıda kişi ve tarih üstte, tek bir ölçüm ortada, ayrıntı bağlantısı ve ileri geri düğmeleri altta kalır. |
| `.pl-source` | YNAB’dan alınan taksiti takvimde, listede ve ayrıntıda **YNAB** etiketiyle ayırt et. Etiket `--tint` zemininde `--accent` rengini kullanır. |

### Hareket ve odak

Basılan düğme 70 ms’de 0,974 ölçeğine iner. Anahtar 220 ms’de, seçenek göstergesi 230 ms’de yer değiştirir. Pencere 250 ms’de açılır. Varsayılan eğri `--ease` değişkenindeki `cubic-bezier(.2,.78,.22,1)` değeridir. Alttan açılan pencereyi tutamacından sürüklerken parmağı takip ettir. Kapatma düğmesini erişilebilir tut.

`prefers-reduced-motion` veya `data-quiet` etkinse CSS geçiş ve animasyonları kapanır. Seçili durum hareket olmadan da okunmalıdır. Pencere açılınca odağı içine al, Sekme ve Shift+Sekme ile içeride dolaştır. Escape bir adım geri döner. Pencere kapanınca odağı açan denetime taşı.

## 5. Grafikler ve tutarlar

[Insights.tsx](./Insights.tsx) grafikleri aynı [Report](./types.ts) üzerinden besler. Grafiğin altındaki açıklama, işaretlerin neyi temsil ettiğini ve kullanıcının neyi seçebileceğini söyler.

| Soru | Görsel | Etkileşim |
|---|---|---|
| Önceki döneme göre ne değişti? | Toplam harcama düz çizgi, önceki dönem kesikli çizgi. | Fareyle, dokunarak veya ok tuşlarıyla bir nokta seç. Önceki dönem etiketinden karşılaştırmayı kapat. |
| En çok hangi gün harcadık? | Günlük sütunlar ve harcama takvimi. 62 günden uzun aralıklarda eğri ve sütunlar aylık gruplanır. | Takvimde günü seçip o günün işlemlerine geç. |
| Nereye harcadık? | Her YNAB kategorisini ayrı dilimde göster. Tutarı en yüksek beş satırı göster ve devamını aynı kartta kaydır. Her satırda ad, gri italik yüzde ve sağa hizalı tutar kullan. | Dilim ve satır aynı kategori filtresini açar. Bölünmüş harcamalarda yalnız ilgili payı topla. |
| Hedefe ne kadar kaldı? | Harcama ve hedef aynı satırda. Çubuğun doluluğu %100’de durur. | Aşım tutarını ayrıca yaz. Kişi satırından hedefleri düzenle. |
| Gelecek ay ne ödenecek? | 6 veya 12 aylık taksit sütunları. | Ayı seç, ödeme günlerini incele, taksite dokunup planı aç. |

[Dönem farkı](./Difference.tsx) için önce seçili bütçenin para birimindeki tutarı, ardından parantez içinde yüzdeyi göster. Farkı kuruş üzerinden hesapla. Artış için yukarı, azalış için aşağı ok kullan. Eşitlikte ok gösterme. Önceki tutar sıfırsa yüzde üretme. Dar kartlarda tutarla başla. Birim seçici yalnız farkı değiştirir. Ana tutarlar ve grafik eksenleri para biriminde kalır. Aynı seçim harcama eğrisinin bilgi kutularına da uygulanır. Altı aylık görünümde her ayı bir önceki ayın karşılık gelen gününe kadar karşılaştır.

Harcama eğrisinin ana çizgisi 3,6 px, önceki dönem çizgisi 2,6 px kalınlığındadır. Yatay eksen gün veya ayı, dikey eksen seçilen bütçenin para birimindeki tutarı gösterir. Aylık görünümde hem günlük hem birikimli grafiğin ekseni son takvim gününde biter. Güncel ayda mavi çizgi, dolgu ve sütunlar yalnız bugüne kadar çizilir. Kesik çizgi önceki ayın tümünü gösterir. Dikey eksenin üst sınırını her iki serinin en yüksek değerini kapsayacak şekilde yukarı yuvarla. Toplam görünümünde birikimli tutarları, günlük görünümde sütunları karşılaştır. Önceki dönem gizlendiğinde ölçeği koru ve dönem adının yanında “Göster” seçeneğini sun. Önceki ay kısaysa son toplamı yatay sürdür. Uzunsa taşan günleri son sütunda tarih aralığıyla birleştir. Her iki farkı da bugüne kadarki bölümle sınırla. Binlik değerlerde “₺10 bin” kullan. Önceki dönemde 5 px çizgi ve 7 px boşluk kullanılır. Böylece iki seri renk farkı algılanmasa bile ayırt edilebilir. Birikimli eğriyi harcama olmayan günlerde yatay tut. Karşılaştırma açıklamasında iki dönemin de tarihlerini belirt.

### Analizdeki dört ek görünüm

[LabCharts.tsx](./LabCharts.tsx) görünümleri, [lab-math.ts](./lab-math.ts) hesapları tanımlar. Her grafik hem Analiz sayfasında hem Özet kartı olarak çalışır. Açıklamada referans tutarının hangi günleri kapsadığını ve kullanıcının neyi değiştirebildiğini belirt.

| Görünüm | Hesap ve sunum | Etkileşim |
|---|---|---|
| Günlük akış · `flow` | Seçilen dönemin en son 21 gününü göster. Günlük bütçe, dönem bütçesinin dönemin tüm günlerine bölünmesiyle bulunur. Limit yoksa görünen günlerin ortalamasını kullan. Sıfır harcamalı günleri hesaba kat. | Sütuna gel, sürükle veya klavyeyle günü seç. Alt satırda farkın yönünü ve tutarını yaz. Satır seçilince o günün işlemlerini aç. |
| Aile yarışı · `race` | Kişi filtresi açıkken de aynı tarihlerde üç üyenin birikimli harcamalarını göster. **Tüm aile** etiketini koru. Çubukları günün en yüksek tutarına oranla. Kişinin rengi sıralamayla değişmez. | Son günü göstererek başla. **Oynat** ilk günden başlatır. Kaydırıcı oynatmayı durdurur ve seçilen günü gösterir. |
| Tahmin konisi · `forecast` | Gerçekleşen tutarı düz çizgi, tahmini kesikli çizgi, değişkenliği boyalı alanla göster. En az iki günlük gözlem ve tahmin edilecek en az bir gün gerekir. | Hesaplama gününü kaydırıcıyla değiştir. Bütçe varsa çizgiyi etiketten açıp kapat. Kapanmış dönemde geçmiş bir günden tahmin yap ve açıklamada gerçekleşen toplamı göster. |
| Akıllı karşılaştırma · `comparison` | Kategorileri tutar farkının büyüklüğüne göre sırala. İlk görünümde en az %15 artan veya azalan kategorilerle yenileri göster. Önceki tutar sıfırsa yüzde yerine **Yeni** yaz. | Tutarı önce, yüzdeyi ikinci sırada göster. Dar kartta ₺/% veya QAR/% seçicisini kullan. Filtreyi kapatınca diğer kategoriler görünür. Yalnız bu dönemde harcaması olan satırlar işlemlere açılır. |

Tahmin konisi hesaplama gününden sonraki işlemleri kullanmaz. O güne kadarki günlük ortalamayı kalan gün sayısıyla çarpıp harcanana ekler. Boyalı alanın yarı genişliği, günlük tutarların örnek standart sapması ile kalan gün sayısının karekökünün çarpımının 1,28 katıdır. Alt sınır gerçekleşmiş tutarın altına inmez. Açıklamada gerçek sonucun bu aralığın dışında kalabileceğini belirt.

### Ayın hikâyesi

[story-data.ts](./story-data.ts) her kartı seçilen kişi ve tarih aralığından üretir. Harcama varsa toplam, en büyük kategori ve en yüksek gün görünür. Aynı işletmede birden fazla alışveriş varsa en sık uğranan işletme eklenir. Limit girildiyse bütçe durumu, girilmediyse günlük ortalama gösterilir. Bekleyen ödemeler varsa taksit kartı eklenir. Hiç kart yoksa şeridi gizle.

[Oynatıcıda](./Stories.tsx) karta dokununca o bölümden, **Baştan izle** ile ilk bölümden başla. İlerleme çubuklarını bölüm sayısına göre oluştur. Her bölüm 6,5 saniye sürer. Basılı tutarken veya sekme görünmüyorken süreyi durdur. Azaltılmış harekette oynatıcı duraklatılmış açılır. Geçişte yeni içeriği `aria-live="polite"` ile duyur.

| Amaç | Dokunma veya fare | Klavye |
|---|---|---|
| İleri | Sağ tarafa dokun, sola ya da yukarı kaydır veya ileri düğmesini kullan. | Sağ veya aşağı ok |
| Geri | Sol tarafa dokun, sağa ya da aşağı kaydır veya geri düğmesini kullan. | Sol veya yukarı ok |
| Duraklat ve sürdür | Üstteki düğmeyi kullan. Basılı tutmak geçici olarak duraklatır. | Oynatıcı odaktayken boşluk |
| Kapat | Kapat düğmesini kullan, ilk kartta aşağı kaydır veya son kartı bitir. | Escape |

Odak oynatıcıda kalır. Alt bağlantı kategori, gün veya işletme filtresiyle İşlemler’e, ilgili kartlarda Bütçe’ye veya Taksitler’e gider.

### Taksitlerde kaynak ve vade

[Aktarım](./backend/ledger.mjs) bütçeleri `list_plans` ile doğrular, hesapları `list_accounts` ile alır, gerçekleşen giderleri `list_transactions` ile ve planlı kayıtları `list_scheduled_transactions` ile okur. Bütçe ve hesaplar ekranında tek bütçe için açılır liste, çoklu hesap seçimi için onay kutuları kullan. Aileye uygulama düğmesini boş veya değişmemiş seçimde kapat. Fatih dışındaki kullanıcılara yalnız etkin seçimi göster. Harcamaları ve taksitleri sunucuda aynı hesaplarla sınırla. Her yenilemede ödeme takviminin tamamını güncelle. Canlı harcama toplamları, karşılaştırmalar ve geçmiş grafiklerinde yalnızca gerçekleşen giderleri kullan.

- [Taksit ayrıştırıcı](./backend/installments.mjs) aile rengi olan planlı çıkışlarda tek bir sıra işareti arar. `7/12` yedinci taksiti belirtir. `Toplam 12, kalan 3` için sıra **12 − 3 + 1 = 10** olur. Tarihleri, sıradan serbest metni ve çelişkili işaretleri taksit olarak yorumlama. Özel olarak işaretli planlı transferin çıkışını takvime al. Genel transfer adını **Borç taksiti** olarak göster. Hedef hesabın adı ve kimliği ile YNAB not metnini saklama. Arayüzdeki “7/12. taksit” açıklamasını sıra ve toplam sayılarından üret.
- Aynı kişi, kaynak hesap, alıcı, kategori, transfer hedefi ve toplam taksit sayısında, aralarında 24–38 gün bulunan ardışık sıraları eşleştir. Kuruş farklarında önce en yakın tutarı, sonra 30 güne en yakın aralığı seç. Her satır en fazla bir önceki ve bir sonraki ödemeyle eşleşir. Eksik veya tekrarlı kayıtlardan yeni tarih üretme.
- [Taksitler](./Planning.tsx) ekranında ilk bekleyen sıra ile toplam taksit sayısını göster. Kalan taksiti **toplam − ilk bekleyen sıra + 1** olarak hesapla. Daha az ödeme tarihi geldiyse kaç ödeme tutarının toplandığını ayrıca yaz. YNAB’da bugün vadesi gelenler dahil edilir. Elle eklenen planlarda başlangıç en erken yarındır. Kullanıcı yalnız kendi oluşturduğu planı kaldırabilir.
- Takvim 6 veya 12 ayı toplar. Plan listesi ve detay tüm kalan vadeleri kapsar. Örneğin 24 taksitin 7–24 arası kayıtları gelirse “7/24. taksit” ve “18 taksit kaldı” görünür. Detayda 18 gerçek tarihi ve tutarı göster. Kalan toplamı satırların toplamından hesapla.

### Hesaplama örneği

Bağımsız örneğin **Ailem** görünümünde 1–19 Aralık harcaması **₺35.284,64** olur. 1–19 Kasım toplamı ₺39.680 olduğu için “₺4.395,36 (%11,1) Kasım ayına göre az” denir. Önceki dönem boşsa yüzde üretme.

| Adım | Örnek sonuç |
|---|---:|
| Aylık bütçe · Üç kişinin limitleri toplamı | ₺65.000 |
| Harcamadan sonra kalan | ₺29.715,36 |
| 31 Aralık’a kadar bekleyen taksitler | ₺4.160 |
| Taksitleri ayırdıktan sonra 13 güne bölünen tutar | ₺25.555,36 |
| Bugün dahil günlük pay, aşağı yuvarlanmış | **₺1.965** |

Günlük pay sıfırın altına inmez. Kapanmış dönemde günlük ortalama gösterilir. Canlı aile görünümünde bir üyenin limiti bile eksikse işlem başına tutarı, günlük ortalamayı ve **Bütçe belirle** eylemini göster. Ekstre kesim günü kapanan döneme dahildir. Özel tarih aralığının bütçesi, kapsadığı takvim ayı sayısıyla çarpılır.

- **Tutar** · `Entry.amount` pozitif gider tutarıdır. İşlem satırında “−₺1.249,90”, kartta “₺1.249,90” göster. `parsePrice`, `price`, `money` ve `percent` yardımcılarını kullan.
- **Tarih** · Veriyi `YYYY-MM-DD` biçiminde taşı. “Bugün”, “19 Ara” veya “19 Ara 2026” göster. Tarih filtresinde iki sınırı da dahil et.
- **YNAB** · Renkler kişiyle eşleşir. Fatih mavi ve yeşil, Şengül mor, Barış turuncudur. Yalnız eşleşen giderler sayılır. Gerçekleşen harcamalarda gelir ve transferleri dışarıda tut. Bölünmüş işlemde ana kayıt varsa yalnız onu say.

## 6. Akışlar ve aile erişimi

- **Harcamanın kaynağı** · Özet → Kategoriler → Market → İşlemler → Migros. Kategori filtresi görünür kalır ve tek dokunuşla kaldırılır.
- **Veri yenileme** · Ayarlar → YNAB. En son tamamlanan aktarımın zamanını göster. Canlı sitede üç üye de özette tema simgesinin yanından veya ayarlardan aktarımı başlatabilir. Aktarım sürerken yenile düğmesini devre dışı bırak. Üç hesap da aynı aile verisini okur. Bağlantı kesilirse son tam aktarımı koru.
- **Bütçe** · Bütçe → Kişi → Aylık bütçe, ekstre kesim günü ve kategori hedefleri → Kaydet. Hedefler değiştiğinde aylık bütçeyi yeniden hesapla ve elle eklenen farkı koru. 28’den sonra **Ayın son günü** seçeneği ayın gerçek son tarihini kullanır.
- **Satıcı** · Özet, işlem listesi, işlem detayı ve taksit planlarında aynı [marka simgelerini](./assets/BRANDS.md) kullan. Türkçe harfleri ve yazım farklarını yerelde eşleştir. Önce uzun marka adını dene. Genel sözcüklerde tam ad ara. Eşleşme belirsizse kategori simgesini göster. Uygulama satıcı adlarıyla harici istek yapmaz.
- **Taksitler** · Ödeme ayı, planlar ve tek planın ödeme günlerinde ilk beş satırın yüksekliğini ölç. Kalan satırları aynı bölge içinde kaydır. Kişi veya ay değişiminde listenin başına dön.
- **Kişiselleştirme** · Ay seçicinin yanından kart sırasını değiştir. Sıralama kişiye özeldir. Grafik seç → Harcama takvimi → Özette öne al. Aynı grafiği iki kez gösterme. Sabitlemeyi kaldırınca varsayılan eğri geri gelir.
- **Oturum** · Sunucu Google kimliğini doğrulamadan aile verisi gösterme. Fatih için varsayılan görünüm **Tüm aile** olsun. Şengül ve Barış için kendi raporlarını aç. Rapor kişisi değiştiğinde oturum sahibini değiştirme. Üç üye de tüm aileyi görebilir. “Bu cihazı hatırla” açıksa oturum yenilendiğinde süre bir yıl uzar. Kapalıysa en fazla 12 saat sürer. Çıkışta sunucu kaydını iptal et.

## 7. Genişletme ve kabul kontrolü

**Yeni grafik** için [Insights.tsx](./Insights.tsx) içindeki `charts` listesine sabit bir kimlik, Türkçe ad, Lucide simgesi, bileşen ve kısa açıklama ekle. Kişi ile dönemi `a.d` üzerinden al. Boş veri ve sabitleme durumlarını tasarla.

**Yeni tema** için [ui.tsx](./ui.tsx) içindeki `themes` listesine bir seçenek ekle. [theme.css](./theme.css) içinde renk rollerini, kartları, bütçe yüzeyini ve altı kategori rengini birlikte tanımla. Koyu ve cam durumlarını uygulama kökünde eşleştir. Aynı tema içinde kullanıcı yazı tipini değiştirebilmeli.

### Teslim öncesi kontrol listesi

- [ ] 320, 390, 768, 1024 ve 1440 px genişlikte uzun işletme adı, kuruşlu tutar ve büyük yazıyı dene. Son satırın alt gezinme veya klavye altında kalmadığını doğrula.
- [ ] Yedi temada seçili, odaklı, devre dışı, boş ve hata durumlarını kontrol et. Lagün ve Kutup’ta saydamlık azaltıldığında aynı metinleri yeniden oku.
- [ ] Yalnızca klavyeyle grafiği incele, işlem aç ve geri dön. Ekran okuyucuyla kişi, kategori, tarih, tutar ve seçimi duyabildiğini doğrula.
- [ ] Aile toplamını üç kişinin toplamı ve altı kategorinin toplamıyla karşılaştır. Ekstre gününü, kısa ayı, sıfır harcamayı, aşımı ve bekleyen taksiti dene.
- [ ] YNAB planında bugünkü ödeme, değişken kuruş, eksik sıra ve 12 ayı aşan vadeyi dene. Not metni veya transfer hedefi ekranda görünmemeli. Gerçekleşen harcamalara gelecek ödeme eklenmemeli.
- [ ] Günlük akışta sıfır harcama, karşılaştırmada tam %15 fark, tahminde kısa dönem ve aile yarışında kişi filtresini dene. Hikâyeyi dokunarak ve klavyeyle gez. Duraklatma, azaltılmış hareket ve ayrıntı bağlantılarını kontrol et.
- [ ] Giriş, izin verilmeyen hesap, hatırlanan oturum ve çıkış akışlarını ayrı ayrı izle.

Hesaplama örneklerini depo kökünden `node --test apps/harcama-v4/model.test.mjs apps/harcama-v4/lab-math.test.mjs apps/harcama-v4/backend/installments.test.mjs` ile çalıştırabilirsin.
