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
| `/bc geri bildirim 4 yorumun` | Geliştirici için rapor hazırlar; göndermeyi sen yaparsın |
| `/bc yardım` | Bu listeyi gösterir |

**Proje sohbetlerinde** komutların çoğu çalışır, farklar şunlar:

- `/bc başla` skill'leri, gerekmeyen bağlayıcıları ve uzun hafızayı birlikte ele alır; tek onayla uygular.
- Yalnızca skill eklenebilir; claude.ai tek bir Projeye eklenti kurmaya izin vermez.
- `kaldır` yalnızca o Projeye eklenen skill'ler, `kapat` ve `aç` bunlar ve bağlayıcılar içindir. Hesaptaki eklentiler [Plugins sayfasından](https://claude.ai/customize/plugins) yönetilir.
- `/bc bağlayıcı`, `/bc kapat vercel`, `/bc aç vercel`: hesabına bağlı Canva, Gmail, Vercel gibi bağlayıcıları yalnızca o Projede gizler. Hesap bağlantısı durur, diğer Projeler etkilenmez; değişiklik yeni işlerde geçerli olur. Aynı bağlayıcıyı iki hesapla bağladıysan ikisi birden kapanır; birini açık bırakmak istersen yaz.
- `/bc rapor`, kapatılan bağlayıcıların istek başına yaklaşık yüzde kaç yer açtığını gösterir. Kısa cevap ve ajan kurallarının etkisi ile gerçek fatura burada ölçülemez.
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

Kayıtlar bilgisayarında `~/.claude/token-yardimcisi` klasöründe durur. Eklenti yalnızca arama, indirme ve güncelleme kontrolü için GitHub'a bağlanır; proje dosyalarını göndermez. Aradığın kelimeler GitHub aramasına gider. Devir notunu hazırlarken sohbetin, normal kullanımdaki gibi Claude'a gider.

Proje sohbetlerinde bağlayıcı kapattıysan, tasarruf tahmini için Projenin `projem/olcum` klasörüne yalnızca sayılar yazılır ve 60 gün sonra silinir.

### Geri bildirim

Eklenti kendiliğinden rapor göndermez. `/bc geri bildirim` yazarsan sürüm, tahmini tasarruf yüzdesi, kurulan ve kapatılan sayıları, puanın ve yorumunla bir metin hazırlar. Proje, dosya ve hesap bilgisi eklemez. Metni okuyup GitHub'da kendin gönderirsin; [Issues](https://github.com/dondurmaci63/better-claude/issues) sayfasında GitHub adınla herkese açık görünür.

## Kaldırma

Eklentiyi Plugins sayfasından kaldır. Kayıtları da silmek istersen `~/.claude/token-yardimcisi` klasörünü sil.

## Geliştirme

```
claude plugin validate .
claude plugin test .
```

Değişiklikler: [CHANGELOG.md](CHANGELOG.md) · Lisans: [MIT](LICENSE)
