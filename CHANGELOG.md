# Değişiklikler

## 1.10.0

- Yeni: `/bc limit`. Claude hakkı bitince, yalnızca yazıldığı projede başka bir yapay zekâ ile çalışan ayrı bir Claude Code penceresi hazırlar: EVREN (DeepSeek) ya da `/bc limit openrouter` ile ücretsiz modeller. Son konuşmayı da yanına kaydeder. Claude ayarlarına dokunmaz; anahtar sohbete ve projeye yazılmaz. Kaldırma: `/bc limit kapat`.

## 1.9.0

- Yeni: bağ sorusu. "Bunu kim kullanıyor, değiştirirsem ne bozulur, bu ikisi nasıl bağlı" sorularını Claude dosyaları tek tek açmadan cevaplar. Yapay zekâ ve kurulum gerektirmez, hep güncel koda bakar.
- Yeni: hareketli video yeteneği. Tarif edilen videoyu, animasyonlu yazıyı ya da tanıtımı HyperFrames ile MP4 yapar; yazıyı çekilmiş videonun üstüne de koyar. Eksik araç varsa kurmadan önce sorar.
- Değişti: Proje sohbetinde eklenti güncellendikten sonra yazılan ilk `/bc`, eski kurulumu da yeni sürüme göre tamamlar; elle yazdıkların korunur.

## 1.8.0

- Yeni: `/bc ekip <iş>`. Kâşif (Haiku), usta ve denetçi (Sonnet) küçük, boş bir sohbetle çalışır; ana sohbet yalnızca yönetir. Ortak iş notu sayesinde iş kaldığı yerden sürer.
- Değişti: Proje sohbetinde `/bc` artık sormadan düzenler: projeye uygun kalıcı ekibi kurar, ilgisiz bağlayıcıları gizler, tekrar eden hafızayı birleştirir. `/bc geri` ile döner. Dışarıdan skill ve hesap değişikliği yine onay ister.
- Yeni: kurulan ekip o Projedeki büyük işlerde komut yazmadan çalışır.
- Yeni: tek eklentide 5 bölümde 9 yetenek (yazılım, tasarım, video, pazarlama, araştırma ve ortak plan). Yalnızca işe uyan dosya okunur.
- Yeni: `ara.py`. Klasörde ya da tabloda yalnızca ilgili satırları bulur.
- Optimizasyon (Proje sohbetleri): büyük kod ve veri dosyasında önce baş ve içindekiler listesi gelir.
- Optimizasyon (Proje sohbetleri): sohbet yaklaşık 140 bin token olunca eskisi özete çevrilir; bitmemiş istekler, kararlar ve kimlikler korunur.
- Optimizasyon (Proje sohbetleri): büyük deponun haritası arka planda kendiliğinden hazırlanır.
- Hepsi `/bc kapat hafif` ile kapanır (ekip hariç).
- Tasarruf benzetimi README'de; kaynaklar ve lisanslar [KAYNAKLAR.md](KAYNAKLAR.md) içinde.

## 1.7.0

- Değişti: komutlar sadeleşti. 28 komut yerine 15; hepsi en fazla iki kelime, arkasına serbest yazı gelebilir. Eski adlar çalışmaya devam eder.
- Yeni: `/bc incele <ne>`. `kod`: hataları ve gereksiz kodu bulur. `ekran`: sayfayı okunurluk, telefon, durumlar ve erişim yönünden denetler. `harita`: büyük kod projesinin haritasını yapay zekâ kullanmadan çıkarır. `hafıza`: uzun hafızayı kısaltmayı önerir.
- Değişti: ilk `/bc` artık `/bc başla` ile aynı işi yapar; `/bc rapor` Code'da doluluğu ve limiti de gösterir.
- Değişti: Proje sohbetinde `/bc bul` skills.sh sıralamasına da bakar.
- Değişti: kısa cevap ve az kod kuralı netleşti; ayrı skill kurmadan her işte geçerlidir.
- Düzeltme: Code sekmesinde Claude'a devredilen komutlar (`claudemd`, serbest cümle) hata veriyordu.
- Temizlik: kullanılmayan üç fonksiyon silindi.
- Fikir kaynakları [KAYNAKLAR.md](KAYNAKLAR.md) içinde. Her yönerge yalnızca kendi komutu yazılınca okunur.

## 1.6.3

- Optimizasyon (Proje sohbetleri): seyrek kullanılan araçların uzun tanımları baştan yüklenmez, Claude gerek duyunca yükler. Hiçbir araç kaldırılmaz.
- Optimizasyon: skill listesindeki uzun tanımlar kısaltılır; skill açılınca tam yönergesi okunur.
- Optimizasyon: çok uzun komut ve bağlayıcı çıktılarının başı, sonu ve hata satırları kalır, ortası sohbete girmez.
- Yeni: `/bc hafif kapat` ve `/bc hafif aç`. `/bc rapor` artık bu üç kazancı da sayar ve bağlamı neyin doldurduğunu gösterir.

## 1.6.2

- Değişti: gönüllü rapor artık günde bir kez ve daha ayrıntılı gider. Code'da genel özet ve proje dökümü tek rapordadır; Proje sohbetinde her Proje kendi raporunu gönderir.
- Yeni: hangi `/bc` komutunun kaç kez kullanıldığı ve hata türleri de sayılır. Yazdığın metin ve adlar tutulmaz.
- Eski rapor izni yeni rapor için geçmez; bir kez yeniden sorulur, evet denmezse gönderilmez.

## 1.6.1

- Değişti: Proje sohbetlerinde rapor izni artık her Projede ayrı değil, bir kez verilir ve aynı bulut ortamını kullanan bütün Projelerde geçerli olur. Tek bir Proje için kapatılabilir.

## 1.6.0

- Yeni: gönüllü otomatik rapor. Kapalı gelir, bir kez sorulur; `/bc rapor aç` ile açılır, `/bc rapor kapat` ile kapanır. Neyin gittiği README'de yazar.
- Optimizasyon: Proje sohbetindeki `/bc` komutları parçalara ayrıldı; her komut yalnızca kendi yönergesini okur.
- Optimizasyon: kapalı bağlayıcıların tanıtım yazıları da Claude'a gönderilmez.
- Yeni: Proje sohbetinde iş çok uzayınca Claude bir kez, yeni mesajla devam etmenin daha ucuz olduğunu hatırlatır.
- Yeni: `/bc kopyala` ve birden çok bağlayıcıyı tek komutla kapatma.

## 1.5.0

- Yeni: `/bc geri bildirim`. Tasarruf tahmini, puan ve yorumla bir rapor hazırlar; kendiliğinden göndermez, GitHub'da kullanıcı gönderir.
- Yeni: Proje sohbetlerinde `/bc rapor`, kapatılan bağlayıcıların tahmini tasarruf yüzdesini gösterir.

## 1.4.1

- Düzeltme: aynı bağlayıcı iki hesapla bağlıysa kapatınca ikinci hesap açık kalıyordu. Artık ikisi birden kapanır; istenirse biri açık bırakılabilir.

## 1.4.0

- Yeni: `/bc başla`. Projeyi baştan sona hazırlar: gereken skill'leri bulur, gerekmeyen bağlayıcı ve eklentileri kapatmayı önerir, tasarruf önerilerini ekler ve hepsini tek onaya sunar.

## 1.3.0

- Yeni: bağlayıcıları (Canva, Gmail, Vercel…) Projeye özel kapatma: `/bc bağlayıcı`, `/bc kapat <ad>`, `/bc aç <ad>`. Kapalı olanın araçları o Projede Claude'a gösterilmez, hesap bağlantısı durur.

## 1.2.0

- Düzeltme: Proje sohbetinde `/bc` yazınca hiç cevap gelmiyordu. Eklentinin kendi komutu orada engelleniyordu; artık mesaj Claude'a ulaşıyor ve `projem` skill'i cevaplıyor.
- Yeni: Proje sohbetlerinde yardım, plan, onayla, iptal, reddet, genel, kapat, aç, geri al, rapor, hafıza ve güncelle komutları. Onay bekleyenler dosyada tutulur, başka bir sohbetten de onaylanabilir.
- Düzeltme: bildirimlerde eklentinin adı iki kez yazıyordu.
- Düzeltme: ilk mesajdan önce sayaçlar "bilinmiyor" yazmıyor.
- Yeni: bulut oturumunda yapılan değişikliğin kalıcı olmadığı söylenir.

## 1.1.0

- Düzeltme: eklentinin adı `better-claude` olunca kod eski adı (`token-yardimcisi`) kullanmaya devam ediyordu. Sayaçlar, panel ve Claude'un çağırdığı araçlar artık doğru ada bağlı. Eski kayıtlar korunur.
- Düzeltme: eklenti yeni adıyla kendini kapatabiliyordu; artık kapatmaz.
- Güvenlik: indirilen bir skill kendi klasörünün dışına dosya yazamaz.
- Düzeltme: "Geri al" başka bir projede yapılan değişikliği geri alabiliyordu; artık yalnızca seçilen projeyi (ve genel ayarları) etkiler.
- Düzeltme: internet yokken yapılan analiz "eksik yok" diye saklanıyordu; artık yeniden denenir.
- Düzeltme: tamamen kaldırılan eklenti "Projelerim" listesinde kalıyordu.
- Düzeltme: klasör içinden kurulan skill'lerin güncelleme kontrolü çalışmıyordu.
- Yeni: her açılışta güncelleme kontrolü ve `/bc güncelle`. Haber verir, kendiliğinden kurmaz.
- Değişti: komut artık `/tasarruf` değil `/bc`.
- Yeni: her özelliğin komutu var; liste için `/bc yardım`. Eklentiler kısa adıyla da yazılabilir.
- Yeni: Proje sohbetleri için `/bc` desteği (`projem` skill'i).
- Yeni: GitHub'dan kurulum (`marketplace.json`).

## 1.0.0

- İlk sürüm.
