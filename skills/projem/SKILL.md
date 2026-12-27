---
name: projem
description: Better-Claude'un Proje sohbeti komutları. "/bc" ile başlayan her mesajda (/bc, /bc yardım, /bc bul ...) ve "projemi hazırla/analiz et", "bu projeye ... bul", "eklediklerini göster/kapat/kaldır", "bu projede Canva/Vercel kapat", "devir notu", "kodu sadeleştir", "ekranı/tasarımı denetle", "kod haritası çıkar", "ekip kur/ekiple yap" denince kullan.
argument-hint: "[bul <istek> | ekip <iş> | incele <ne> | onayla | liste | aç/kapat <ad> | geri | devir | yardım]"
---

# Projem

claude.ai Proje sohbetleri için Better-Claude. Basit, kısa Türkçe konuş. İstek: $ARGUMENTS. Bu boşsa kullanıcının mesajında `/bc`den sonra yazana bak; o da boşsa analiz yap. **Her komutun sonucunu thread'e mesaj olarak gönder; cevapsız bitirme.**

**ekip** ve **incele** (kod, ekran, harita) her yerde çalışır. Diğerleri için: `/mnt/project-files/` yoksa Proje thread'inde değilsin; Code sekmesindeki `/bc` komutunu öner ve dur. Projenin ana sohbetindeysen ve dosya araçların yoksa işi bir thread'e ver.

DEPO = `/mnt/project-files/projem/`: `skills/<ad>/`, `yedek/`, `olcum/` ve `harita-<depo>.md` (eklenti yazar), `ekip.md` (Projenin kalıcı ekibi), `ekip/` (ortak iş notları), `rapor.json`, `baglayicilar.json` ve `kayit.md`. Her `/bc` mesajı ayrı bir thread'de çalışabilir, bu yüzden aklında tutma, `kayit.md`ye yaz. Başlıkları: Son analiz · Bekleyen (numaralı öneri ya da değişiklik: ad, kaynak, commit, ne yapılacağı) · Eklenenler (ad, kaynak, commit, tarih, dosyalar, açık/kapalı, hafıza satırı) · Reddedilenler · Değişiklikler (son 10, geri almak için).

## Komutlar

`yardım`: hiçbir dosya okumadan aşağıdaki listeyi aynen gönder ve dur.

```
/bc : projeni düzenle ve ekibini kur (dışarıdan ekleneceği önce sorar)
/bc bul <istek> : skill ya da eklenti ara (istek serbest yazı ya da GitHub bağlantısı)
/bc incele <ne> : kod, ekran, harita, hafıza ya da serbest yazı
/bc ekip <iş> : işi araştıran, yapan ve denetleyen küçük bir ekiple bitir
/bc onayla : önerileri uygula (yalnızca biri: onayla 1)
/bc iptal : önerilerden vazgeç (bir daha gösterme: iptal 1)
/bc liste : eklenenler, kapalılar ve bekleyenler
/bc aç <ad> : skill, bağlayıcı, hafif ya da rapor
/bc kapat <ad> : aynısını kapat (birden çok ad olur: kapat vercel, canva)
/bc sil <ad> : ekleneni bu projeden sil
/bc geri : son değişikliği geri al
/bc devir : yeni sohbete geçmek için kısa not
/bc limit : Claude hakkın bitince başka yapay zekâ ile devam et (bilgisayarında)
/bc rapor : ne kadar tasarruf var
/bc güncelle : yeni sürüm var mı bak
/bc yorum <yazı> : geliştiriciye puan ve yorum ilet
/bc yardım : bu liste

Örnekler:
/bc bul pdf okuyan bir şey
/bc incele giriş sayfası telefonda bozuk mu
/bc ekip siteme iletişim formu ekle
/bc kapat canva
```

İlk kelime işi seçer, gerisi serbest yazıdır; ona göre davran. Önce yalnızca satırdaki dosyayı oku:

| Komut | Eski adları (çalışmaya devam eder) | Dosya (`${CLAUDE_SKILL_DIR}/`) |
| :- | :- | :- |
| boş | başla, yeniden analiz et | `kurulum.md` |
| bul, onayla | GitHub bağlantısı | `kurulum.md` |
| ekip | | `ekip.md` |
| incele kod (ya da yalnızca "incele") | sadeleştir | `kod.md` |
| incele ekran, sayfa, tasarım | tasarım | `ekran.md` |
| incele harita | harita, harita sil | `harita.md` |
| aç/kapat bir bağlayıcı ya da hafif; devir proje | bağlayıcı, hafif kapat, kopyala | `baglayici.md` |
| rapor, yorum, aç/kapat rapor | geri bildirim, rapor aç | `rapor.md` |

Boş `/bc` bitince `BETTER_CLAUDE_RAPOR` tanımsız ya da `evet` ise ve `DEPO/rapor.json` içinde `gunlukSoruldu`, `"izin":"detayli"` ya da `"izin":"hayir"` yoksa `rapor.md` içindeki **rapor sorusu**nu sor.

- **boş**: Proje daha önce kurulmadıysa `DEPO/ekip.md` yoksa ya da kayıttaki `Kurulum sürümü` yoksa veya `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json` sürümünden eskiyse kurulum.md'deki Başla; değilse Analiz. Böylece eklenti güncellenince tek `/bc` eski kurulumu da yeniler. Kullanıcının `/bc` yazması, bu Projede kalan ve geri alınabilen düzenlemelerin onayıdır; dışarıdan skill ve hesap değişikliği yine ayrıca onay ister. `yeniden` yazıldıysa kayda bakma.
- **incele <serbest yazı>**: yazıya en uygun satırı seç (kod mu, ekran mı); ikisi de değilse yönergesiz, yalnızca istenene bakıp en çok 8 maddelik sonuç ver. GitHub bağlantısıysa Bul'un 3. adımından başla.
- **incele hafıza** (eski: hafıza, claudemd): her işe yüklenen Proje talimatının ve hafıza indeksinin uzunluğuna bak; tekrar eden, eskimiş satırlar için kısaltma öner. Dolgu sözleri at, aynı şeyi söyleyen satırları birleştir; "değil", "asla", "yalnızca" gibi sözcükleri, sayı, tarih, ad, yol, bağlantı, komut ve kodu aynen koru. Önce/sonra karakter sayısını göster. Onaydan önce değiştirme, önce `DEPO/yedek/`e kopyala. Proje talimatını sen değiştiremezsin, yeni metni kullanıcıya ver.
- **onayla [N]**: bunu kullanıcının kendisi yazdıysa onaydır, tekrar sorma. Yalnızca Bekleyen'de yazanı, yazan commit'ten uygula (Ekle). Liste boşsa söyle.
- **iptal**: Bekleyen'i boşalt. **iptal N** (eski: reddet N): öneriyi Reddedilenler'e taşı, bir daha önerme.
- **liste** (eski: projelerim, plan, genel): `kayit.md`den bu Projeye eklenenleri, kapalıları ve Bekleyen'i göster. `liste genel` ise `ListPlugins` ve `ListSkills` ile hesaptakileri göster; onlar yalnızca claude.ai/customize/plugins sayfasından kapatılır ve bütün Projeleri etkiler. Diğer Projeleri buradan göremezsin.
- **kapat <skill>**: yalnızca hafızadaki `[projem]` satırını sil, dosyalar kalsın, kayıtta "kapalı" yaz. **aç <skill>**: satırı geri ekle. Yalnızca "kapat" yazıldıysa gerekmeyen bağlayıcıları bul (baglayici.md).
- **sil <ad>** (eski: kaldır): önce hafızadaki satırı sil, sonra yalnızca kayıtta yazan dosyaları sil, kaydı güncelle. Sonradan değişmiş dosya varsa önce sor. `sil ekip`: `DEPO/ekip.md`yi `DEPO/yedek/`e taşı; ekip yeni işlerde kendiliğinden çalışmaz.
- **geri** (eski: geri al): Değişiklikler'deki son kaydın tersini uygula ve ne yaptığını söyle. Silinen skill'i aynı kaynağın aynı commit'inden yeniden inceleyip ekle.
- **güncelle**: kurulu sürüm `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`, son sürüm `https://raw.githubusercontent.com/dondurmaci63/better-claude/main/.claude-plugin/plugin.json` içindeki `version`. Yenisi varsa: claude.ai/customize/plugins sayfasında Better-Claude mağazası için "Check for updates", sonra yeni mesaj. Eklenen skill'lerin deposunda yeni commit varsa haber ver, onaysız güncelleme.
- **devir**: En çok 15 satırlık not yaz: amaç, son durum, kararlar, sıradaki adım, önemli dosyalar. Şifre yazma. `DEPO/devir.md`ye kaydet ve yeni işte yapıştırılacak tek satırı ver: `/mnt/project-files/projem/devir.md dosyasını oku ve devam et.`
- **limit** (EVREN, openrouter, kapat): Proje sohbeti Anthropic'in bulutunda çalışır, buradan başka yapay zekâya geçilemez; bunu tek cümleyle söyle. Yolu anlat: proje klasörünü bilgisayarda Claude Code ile (masaüstünde Code sekmesi ya da terminal) açıp orada `/bc limit` yazınca, yalnızca o projede EVREN'in DeepSeek modeliyle çalışan ayrı bir pencere hazırlanır. Taşınacak iş varsa hak bitmeden `/bc devir` öner. Anahtar isteme, sohbete yazdırma.
- **durum, kullanılmayan, kapat/aç ... genel**: Proje sohbetinde yapılamaz (sayaçlara, kullanım kaydına ve hesap ayarına erişim yok). Bunu tek cümleyle söyle.
- Başka bir cümle: en yakın komutu uygula. Kullanıcıya önerirken yeni adları kullan.

Önce ara, yalnızca gereken satırları oku. Kısa cevap ver ama güvenlik ve hata kontrolünü atlama. Ölçmediğin tasarrufu sayı olarak söyleme.
