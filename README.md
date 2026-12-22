# Better-Claude

Claude için eklenti yardımcısı: projeni tanır, gereken eklenti ve skill'leri bulur, yalnızca o projeye kurar ve token harcamasını azaltmaya çalışır. Hiçbir şeyi onayın olmadan kurmaz.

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
| `/bc başla` | İlk kurulum: Projeyi tanır, eksikleri ve gerekmeyenleri bulur, tek listede onayına sunar |
| `/bc` | Projeyi analiz eder, eksik varsa önerir |
| `/bc yeniden analiz et` | Kayıtlı sonucu kullanmadan baştan bakar |
| `/bc bul pdf` | Eklenti ya da skill arar |
| `/bc <GitHub bağlantısı>` | Verdiğin bağlantıyı inceler |
| `/bc plan` | Onay bekleyen değişiklikleri gösterir |
| `/bc onayla` | Bekleyen değişiklikleri uygular |
| `/bc iptal` | Bekleyenlerden vazgeçer |
| `/bc reddet 1` | O öneriyi bir daha göstermez |
| `/bc projelerim` | Projelerini ve kurulanları gösterir |
| `/bc genel` | Bütün projelerde geçerli eklentileri gösterir |
| `/bc kapat <ad>` | Bu projede kapatır; sonuna `genel` yazarsan hepsinde |
| `/bc aç <ad>` | Bu projede açar; sonuna `genel` yazarsan hepsinde |
| `/bc kaldır <ad>` | Bu projeden kaldırır |
| `/bc kullanılmayan` | İki haftadır kullanmadıklarını bulur |
| `/bc geri al` | Son değişikliği geri alır |
| `/bc durum` | Sohbet doluluğunu ve kalan limiti gösterir |
| `/bc rapor` | Önce/sonra token karşılaştırması (tahmini) |
| `/bc devir` | Yeni sohbete geçmek için kısa not hazırlar (token harcar) |
| `/bc claudemd` | CLAUDE.md uzunsa kısaltma önerir (token harcar) |
| `/bc güncelle` | Yeni sürüm varsa kurar ya da nasıl kurulacağını söyler |
| `/bc geri bildirim 4 yorumun` | Geliştiriciye puanını ve yorumunu iletir |
| `/bc rapor aç` | Gönüllü günlük raporu açar; `/bc rapor kapat` kapatır |
| `/bc yardım` | Bu listeyi gösterir |

**Proje sohbetlerinde** komutların çoğu çalışır, farklar şunlar:

- **Hafif çalışma** kendiliğinden açıktır: seyrek kullanılan araçların tanımı gerektiğinde yüklenir, skill listesi kısaltılır, 16.000 karakteri aşan çıktıların ortası çıkarılır (baş, son ve hata satırları kalır). Bir şey eksik gelirse `/bc hafif kapat` ile o Projede kapatabilirsin.
- `/bc başla` skill'leri, gerekmeyen bağlayıcıları ve uzun hafızayı birlikte ele alır; tek onayla uygular.
- Yalnızca skill eklenebilir; claude.ai tek bir Projeye eklenti kurmaya izin vermez.
- `kaldır` yalnızca o Projeye eklenen skill'ler, `kapat` ve `aç` bunlar ve bağlayıcılar içindir. Hesaptaki eklentiler [Plugins sayfasından](https://claude.ai/customize/plugins) yönetilir.
- `/bc bağlayıcı`, `/bc kapat vercel`, `/bc aç vercel`: hesabına bağlı Canva, Gmail, Vercel gibi bağlayıcıları yalnızca o Projede gizler. Hesap bağlantısı durur, diğer Projeler etkilenmez; değişiklik yeni işlerde geçerli olur. Aynı bağlayıcıyı iki hesapla bağladıysan ikisi birden kapanır; birini açık bırakmak istersen yaz.
- `/bc rapor`, kapatılan bağlayıcıların istek başına yaklaşık yüzde kaç yer açtığını gösterir. Kısa cevap ve ajan kurallarının etkisi ile gerçek fatura burada ölçülemez.
- `/bc kopyala`: bu Projedeki düzeni başka bir Projeye taşımak için yapıştırılacak satırları verir. Bağlayıcıları topluca da kapatabilirsin: `/bc kapat vercel, canva`.
- İş çok uzayınca (yaklaşık 150 bin token) Claude bir kez, yeni mesajla devam etmenin daha ucuz olduğunu hatırlatır.
- `/bc projelerim` yalnızca içinde bulunduğun Projeyi gösterir.
- `/bc claudemd` yerine `/bc hafıza` var: Proje hafızası uzunsa kısaltma önerir.
- `/bc durum`, `/bc kullanılmayan`, `kapat/aç … genel`, tuş ve sayaçlar çalışmaz.
- Komutları Claude cevapladığı için her biri az da olsa token harcar.

**Bulut oturumlarında** commit edilmeyen değişiklikler sonraki oturuma taşınmaz; kurulan skill'in kalması için `.claude/skills` klasörünü commit et.

## Ne yapar

- Projeyi dosya adlarından tanır; `.env` ve şifre dosyalarını açmaz. Proje değişmediyse yeniden analiz etmez.
- Önce resmi mağazaya, sonra Anthropic'in skill deposuna, sonra GitHub'a bakar; en çok 3 öneri gösterir.
- GitHub'dan gelen kodu kurmadan önce bilinen tehlikeli kalıplara karşı tarar. Bu tarama garanti değildir; tanımadığın kaynağı kurmadan önce kendin de bak.
- Genel eklentileri silmez, kapatır. Her değişiklikten önce yedek alır, "Geri al" ile döner.
- Her açılışta yeni sürüm var mı diye bakar (token harcamaz); Proje sohbetlerinde bunu `/bc` analizinde ve `/bc güncelle` ile yapar. Projeye kurulan skill'leri günde bir kez kontrol eder. Haber verir, onaysız kurmaz.
- Sohbet büyüyünce uyarır ve kısa bir devir notu hazırlar.
- Ajanları yalnızca bağımsız parçalarda kullanmaya yönlendirir; 3'ten fazlası için sorar.

Tasarruf miktarı projeye göre değişir; eklentinin gösterdiği rakamlar tahminidir.

## Gizlilik

Kayıtlar bilgisayarında `~/.claude/token-yardimcisi` klasöründe durur. Eklenti arama, indirme ve güncelleme kontrolü için GitHub'a, yalnızca izin verirsen rapor için Firebase'e bağlanır; proje dosyalarını göndermez. Aradığın kelimeler GitHub aramasına gider. Devir notunu hazırlarken sohbetin, normal kullanımdaki gibi Claude'a gider.

Proje sohbetlerinde tasarruf tahmini, kullanılan `/bc` komutları ve hata türleri için Projenin `projem/olcum` klasörüne yalnızca sayılar yazılır ve 60 gün sonra silinir. Code'da komut ve hata sayıları kayıt klasöründe tutulur. Rapor izni yoksa bu sayılar hiçbir yere gitmez.

### Geri bildirim ve otomatik rapor

Otomatik rapor **kapalı** gelir. Eklenti bir kez sorar; `/bc rapor aç` yazmadıkça hiçbir rapor gönderilmez. Açarsan günde bir kez, Claude'u o gün ilk kullandığında şunlar gider:

- gün, eklenti ve Claude Code sürümü, kullanıldığı yer (Proje sohbeti ya da Code)
- tahmini tasarruf yüzdesi, kaç ölçüme dayandığı, ortalama token
- kurulan eklenti ve skill, kapatılan bağlayıcı ve gizlenen araç sayısı
- hangi `/bc` komutunun kaç kez kullanıldığı ve hata türlerinin sayısı (`yardim 3, bul 1` gibi; komuttan sonra yazdığın metin gitmez)
- raporlarını yan yana getiren rastgele bir kimlik; hesabından türetilmez
- Code'da proje sayısı ve ad yerine "Proje 1, Proje 2" diye proje başına aynı sayılar; Proje sohbetinde Projenin rastgele kodu
- `/bc geri bildirim` yazarsan puanın ve yorumun

Proje, dosya, eklenti, bağlayıcı, hesap adı ve sohbet içeriği gönderilmez. Raporlar geliştiricinin Google Firebase veritabanında toplanır ve oradan dışarıya okunamaz ([kurallar](firebase/firestore.rules)). Google, her internet isteğinde olduğu gibi IP adresini görür. İstediğin an `/bc rapor kapat` yazabilirsin.

Proje sohbetlerinde `/bc rapor aç` izni bir kez verir: bulut ortamına, senin onay kartınla `BETTER_CLAUDE_RAPOR=detayli-<rastgele kimlik>` değişkenini ekler. Aynı ortamı kullanan bütün Projelerde geçerlidir. Projeler birbirini göremediği için her Proje kendi raporunu günde bir kez gönderir. 1.6.1 ve öncesinde verilen `evet` izni günlük rapor için geçmez, yeniden sorulur. İstersen tek bir Projede kapatabilirsin.

İzin vermeden de geri bildirim yazabilirsin: `/bc geri bildirim` metni hazırlar, GitHub'da kendin gönderirsin. O zaman [Issues](https://github.com/dondurmaci63/better-claude/issues) sayfasında GitHub adınla herkese açık görünür.

## Kaldırma

Eklentiyi Plugins sayfasından kaldır. Kayıtları da silmek istersen `~/.claude/token-yardimcisi` klasörünü sil.

## Geliştirme

```
claude plugin validate .
claude plugin test .
```

Değişiklikler: [CHANGELOG.md](CHANGELOG.md) · Lisans: [MIT](LICENSE)
