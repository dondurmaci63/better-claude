# Better-Claude

Claude için eklenti yardımcısı: projeni tanır, gereken eklenti ve skill'leri bulur, yalnızca o projeye kurar ve token harcamasını azaltmaya çalışır. Dışarıdan hiçbir şeyi onayın olmadan kurmaz.

> Topluluk eklentisidir; Anthropic'in resmi ürünü değildir. (Unofficial community plugin, not affiliated with Anthropic.)

## Kurulum

**Claude uygulaması veya claude.ai:** [Customize > Plugins](https://claude.ai/customize/plugins) sayfasında **Add > Add marketplace** seç, `dondurmaci63/better-claude` yaz, listeden Better-Claude'u ekle. Yeni sürümlerin kendiliğinden gelmesi için **Sync automatically** seçeneğini aç.

**Terminal:**

```
claude plugin install better-claude --marketplace dondurmaci63/better-claude
```

Sonra yeni bir sohbet aç.

## Kullanım

| Nerede | Nasıl |
| :- | :- |
| Code sekmesi, terminal | Mesaj kutusunun üstündeki **Projemi analiz et** tuşu ya da `/bc` |
| claude.ai Proje sohbetleri | `/bc yardım` ya da "projemi analiz et" yaz. Komutu Claude cevaplar, tuş burada görünmez |

## Komutlar

Liste her zaman `/bc yardım` ile de çıkar. Proje sohbetlerindeki farklar tablonun altında.

| Komut | Ne yapar |
| :- | :- |
| `/bc` | Proje sohbetinde: projeyi düzenle ve ekibini kur. Code'da: eksikleri ve gereksizleri tek listede öner |
| `/bc bul <istek>` | skill ya da eklenti ara (istek serbest yazı ya da GitHub bağlantısı) |
| `/bc incele <ne>` | kod, ekran, harita, hafıza ya da serbest yazı |
| `/bc ekip <iş>` | işi araştıran, yapan ve denetleyen küçük bir ekiple bitir |
| `/bc onayla` | önerileri uygula (yalnızca biri: onayla 1) |
| `/bc iptal` | önerilerden vazgeç (bir daha gösterme: iptal 1) |
| `/bc liste` | eklenenler, kapalılar ve bekleyenler |
| `/bc aç <ad>` | skill, bağlayıcı, hafif ya da rapor |
| `/bc kapat <ad>` | aynısını kapat (birden çok ad olur: kapat vercel, canva) |
| `/bc sil <ad>` | ekleneni bu projeden sil |
| `/bc geri` | son değişikliği geri al |
| `/bc devir` | yeni sohbete geçmek için kısa not |
| `/bc limit` | Claude hakkın bitince bu projede başka yapay zekâ ile devam et (yalnızca bilgisayarında) |
| `/bc rapor` | ne kadar tasarruf var |
| `/bc güncelle` | yeni sürüm var mı bak |
| `/bc yorum <yazı>` | geliştiriciye puan ve yorum ilet |
| `/bc yardım` | bu liste |

1.7.0 öncesindeki uzun komutlar (`/bc başla`, `/bc geri al`, `/bc rapor aç`...) da çalışır. Code'da ayrıca `/bc kapat kullanılmayan`, `/bc liste genel` ve sonuna `genel` ekleyerek bütün projelerde açma/kapatma vardır.

**Bağ sorusu**: "bunu kim kullanıyor, değiştirirsem ne bozulur?" diye normal yaz; Claude dosyaları tek tek açmadan import bağlarından cevaplar. Python gerekir, başka kurulum istemez.

**Proje sohbetlerinde** komutların çoğu çalışır, farklar şunlar:

- **Hafif çalışma** kendiliğinden açıktır: seyrek kullanılan araçların tanımı gerektiğinde yüklenir, skill listesi kısaltılır, 16.000 karakteri aşan çıktıların ortası çıkarılır (baş, son ve hata satırları kalır). 24.000 karakteri aşan kod ve veri dosyalarında önce ilk 60 satır ve içindekiler listesi gelir. Sohbet yaklaşık 140 bin token olunca Claude Code eskiyi kendi özetine çevirir (uygulamanın sınırı daha yüksektir; eklenti bu oturumda `CLAUDE_CODE_AUTO_COMPACT_WINDOW` değerini düşürür, senin yazdığın değere dokunmaz). 40 ve üzeri kod dosyası olan deponun haritası arka planda Projenin `projem/` klasörüne yazılır. Bir şey eksik gelirse `/bc kapat hafif` ile o Projede kapatabilirsin.
- `/bc` sormadan şunları yapar: projeye uygun kalıcı ekibi kurar, açıkça ilgisiz bağlayıcıları o Projede gizler, hafızadaki tekrarları yedek alarak birleştirir. `/bc geri` hepsini geri alır. Dışarıdan skill eklemek ve hesabını değiştirmek için yine onayını ister.
- Yalnızca skill eklenebilir; claude.ai tek bir Projeye eklenti kurmaya izin vermez.
- `sil` yalnızca o Projeye eklenen skill'ler, `kapat` ve `aç` bunlar ve bağlayıcılar içindir. Hesaptaki eklentiler [Plugins sayfasından](https://claude.ai/customize/plugins) yönetilir.
- `/bc kapat`, `/bc kapat vercel`, `/bc aç vercel`: hesabına bağlı Canva, Gmail, Vercel gibi bağlayıcıları yalnızca o Projede gizler. Hesap bağlantısı durur, diğer Projeler etkilenmez; değişiklik yeni işlerde geçerli olur. Aynı bağlayıcıyı iki hesapla bağladıysan ikisi birden kapanır; birini açık bırakmak istersen yaz.
- `/bc rapor`, kapatılan bağlayıcıların istek başına yaklaşık yüzde kaç yer açtığını gösterir. Kısa cevap ve ajan kurallarının etkisi ile gerçek fatura burada ölçülemez.
- `/bc devir proje`: bu Projedeki düzeni başka bir Projeye taşımak için yapıştırılacak satırları verir. Bağlayıcıları topluca da kapatabilirsin: `/bc kapat vercel, canva`.
- İş çok uzayınca (yaklaşık 150 bin token) Claude bir kez, yeni mesajla devam etmenin daha ucuz olduğunu hatırlatır.
- `/bc liste` yalnızca içinde bulunduğun Projeyi gösterir.
- `/bc incele hafıza`: Proje hafızası uzunsa kısaltma önerir.
- `/bc kapat kullanılmayan`, `kapat/aç … genel`, tuş ve sayaçlar çalışmaz.
- Komutları Claude cevapladığı için her biri az da olsa token harcar.

**Bulut oturumlarında** commit edilmeyen değişiklikler sonraki oturuma taşınmaz; kurulan skill'in kalması için `.claude/skills` klasörünü commit et.

## Ne yapar

- Projeyi dosya adlarından tanır; `.env` ve şifre dosyalarını açmaz. Proje değişmediyse yeniden analiz etmez.
- Önce resmi mağazaya, sonra Anthropic'in skill deposuna, sonra GitHub'a bakar; en çok 3 öneri gösterir.
- GitHub'dan gelen kodu kurmadan önce bilinen tehlikeli kalıplara karşı tarar. Bu tarama garanti değildir; tanımadığın kaynağı kurmadan önce kendin de bak.
- Genel eklentileri silmez, kapatır. Her değişiklikten önce yedek alır, "Geri al" ile döner.
- Her açılışta yeni sürüm var mı diye bakar (token harcamaz); Proje sohbetlerinde bunu `/bc` analizinde ve `/bc güncelle` ile yapar. Projeye kurulan skill'leri günde bir kez kontrol eder. Haber verir, onaysız kurmaz.
- Sohbet büyüyünce uyarır ve kısa bir devir notu hazırlar.
- Bütün dosyaları okumak yerine `ara.py` ile yalnızca ilgili satırları bulur; yapay zekâ kullanmaz, internete çıkmaz.
- Ajanları yalnızca bağımsız parçalarda kullanmaya yönlendirir; 3'ten fazlası için sorar.

Tasarruf miktarı projeye göre değişir; eklentinin gösterdiği rakamlar tahminidir.

## Ekip

`/bc ekip <iş>` yazınca ana sohbet kaptan olur; ortak bir iş notu yazar ve gerekirse şu yardımcıları çağırır:

| Kim | İşi | Model |
| :- | :- | :- |
| kâşif | arar, okur, araştırır; dosya değiştirmez | Haiku |
| usta | bir parçayı yapar ve dener | Sonnet |
| denetçi | biten işi taze gözle denetler; dosya değiştirmez | Sonnet |

Yardımcılar yalnızca işe uyan yeteneği okur: plan, hata bulma, test, tasarım, metin, kısa video, video kurgu, hareketli video, SEO, araştırma. Küçük işte ekip çağrılmaz. Proje sohbetinde `/bc` bir kez yazılınca ekip o Projede kalıcı olur (`projem/ekip.md`) ve büyük işlerde komut yazmadan çalışır; bu durumda sınır 3 yerine 5 yardımcıdır. Yayınlama, silme ve dışarı mesaj yine senin onayını ister.

### Ne kadar tasarruf?

Sahte bir API ile aynı iş adımları tekrar oynatıldı (gerçek Claude Code 2.1.356, Proje sohbetine benzer 60 bin token sabit yük). Sayılar bütün isteklerde okunan token toplamıdır:

| İş | 1.7.0 | 1.8.0 | Fark |
| :- | -: | -: | -: |
| 36 adım, ekiple | 3,76 milyon | 1,19 milyon | %69 az (girdi ücreti yaklaşık %59 az) |
| 36 adım, ekipsiz | 3,76 milyon | 3,43 milyon | %9 az |
| 100 adım, ekipsiz | 12,76 milyon | 9,76 milyon | %24 az |
| 5 adım | 0,38 milyon | 0,38 milyon | fark yok |

Bu bir benzetimdir: ekibin aynı işi aynı sayıda adımda bitirdiği varsayılır, cevap yazma maliyeti sayılmaz. Sabit yükün küçük olduğu Code sekmesinde kazanç daha az olur, ekip orada daha pahalı bile gelebilir.

## Gizlilik

Kayıtlar bilgisayarında `~/.claude/token-yardimcisi` klasöründe durur. Eklenti arama, indirme ve güncelleme kontrolü için GitHub'a, yalnızca izin verirsen rapor için Firebase'e bağlanır; proje dosyalarını göndermez. Aradığın kelimeler GitHub aramasına gider. Devir notunu hazırlarken sohbetin, normal kullanımdaki gibi Claude'a gider.

Proje sohbetlerinde tasarruf tahmini, kullanılan `/bc` komutları ve hata türleri için Projenin `projem/olcum` klasörüne yalnızca sayılar yazılır ve 60 gün sonra silinir. Code'da komut ve hata sayıları kayıt klasöründe tutulur. Rapor izni yoksa bu sayılar hiçbir yere gitmez.

### Geri bildirim ve otomatik rapor

Otomatik rapor **kapalı** gelir. Eklenti bir kez sorar; `/bc aç rapor` yazmadıkça hiçbir rapor gönderilmez. Açarsan günde bir kez, Claude'u o gün ilk kullandığında şunlar gider:

- gün, eklenti ve Claude Code sürümü, kullanıldığı yer (Proje sohbeti ya da Code)
- tahmini tasarruf yüzdesi, kaç ölçüme dayandığı, ortalama token
- kurulan eklenti ve skill, kapatılan bağlayıcı ve gizlenen araç sayısı
- hangi `/bc` komutunun kaç kez kullanıldığı ve hata türlerinin sayısı (`yardim 3, bul 1` gibi; komuttan sonra yazdığın metin gitmez)
- raporlarını yan yana getiren rastgele bir kimlik; hesabından türetilmez
- Code'da proje sayısı ve ad yerine "Proje 1, Proje 2" diye proje başına aynı sayılar; Proje sohbetinde Projenin rastgele kodu
- `/bc yorum` yazarsan puanın ve yorumun

Proje, dosya, eklenti, bağlayıcı, hesap adı ve sohbet içeriği gönderilmez. Raporlar geliştiricinin Google Firebase veritabanında toplanır ve oradan dışarıya okunamaz ([kurallar](firebase/firestore.rules)). Google, her internet isteğinde olduğu gibi IP adresini görür. İstediğin an `/bc kapat rapor` yazabilirsin.

Proje sohbetlerinde `/bc aç rapor` izni bir kez verir: bulut ortamına, senin onay kartınla `BETTER_CLAUDE_RAPOR=detayli-<rastgele kimlik>` değişkenini ekler. Aynı ortamı kullanan bütün Projelerde geçerlidir. Projeler birbirini göremediği için her Proje kendi raporunu günde bir kez gönderir. 1.6.1 ve öncesinde verilen `evet` izni günlük rapor için geçmez, yeniden sorulur. İstersen tek bir Projede kapatabilirsin.

İzin vermeden de geri bildirim yazabilirsin: `/bc yorum` metni hazırlar, GitHub'da kendin gönderirsin. O zaman [Issues](https://github.com/dondurmaci63/better-claude/issues) sayfasında GitHub adınla herkese açık görünür.

## Kaldırma

Eklentiyi Plugins sayfasından kaldır. Kayıtları da silmek istersen `~/.claude/token-yardimcisi` klasörünü sil.

## Geliştirme

```
claude plugin validate .
claude plugin test .
```

Değişiklikler: [CHANGELOG.md](CHANGELOG.md) · Kaynaklar: [KAYNAKLAR.md](KAYNAKLAR.md) · Lisans: [MIT](LICENSE)
