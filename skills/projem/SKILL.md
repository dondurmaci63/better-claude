---
name: projem
description: Better-Claude'un Proje sohbeti komutları. "/bc" ile başlayan her mesajda (/bc, /bc yardım, /bc bul ...) ve "projemi hazırla/analiz et", "bu projeye ... bul", "eklediklerini göster/kapat/kaldır", "bu projede Canva/Vercel kapat", "devir notu" denince kullan.
argument-hint: "[yardım | bul <ihtiyaç> | onayla | projelerim | kapat <ad> | devir | ...]"
---

# Projem

claude.ai Proje sohbetleri için Better-Claude. Basit, kısa Türkçe konuş. İstek: $ARGUMENTS. Bu boşsa kullanıcının mesajında `/bc`den sonra yazana bak; o da boşsa analiz yap. **Her komutun sonucunu thread'e mesaj olarak gönder; cevapsız bitirme.**

`/mnt/project-files/` yoksa Proje thread'inde değilsin: Code sekmesindeki `/bc` komutunu öner ve dur. Projenin ana sohbetindeysen ve dosya araçların yoksa işi bir thread'e ver.

DEPO = `/mnt/project-files/projem/`: `skills/<ad>/`, `yedek/`, `olcum/` (eklenti yazar, elleme), `rapor.json`, `baglayicilar.json` ve `kayit.md`. Her `/bc` mesajı ayrı bir thread'de çalışabilir, bu yüzden aklında tutma, `kayit.md`ye yaz. Başlıkları: Son analiz · Bekleyen (numaralı öneri ya da değişiklik: ad, kaynak, commit, ne yapılacağı) · Eklenenler (ad, kaynak, commit, tarih, dosyalar, açık/kapalı, hafıza satırı) · Reddedilenler · Değişiklikler (son 10, geri almak için).

## Komutlar

`yardım`: hiçbir dosya okumadan aşağıdaki listeyi aynen gönder ve dur.

```
PROJE
/bc başla: Projeyi baştan sona hazırla (analiz, skill, bağlayıcı, tasarruf), tek onayla
/bc: projeyi analiz et, eksik varsa öner
/bc yeniden analiz et: kayda bakmadan baştan bak
/bc bul <ihtiyaç>: skill ara (örnek: /bc bul pdf)
/bc <GitHub bağlantısı>: verdiğin bağlantıyı incele
/bc plan: onay bekleyenleri göster
/bc onayla: bekleyenleri uygula (tek biri için: /bc onayla 1)
/bc iptal: bekleyenlerden vazgeç
/bc reddet <numara>: o öneriyi bir daha gösterme

YÖNETİM
/bc projelerim: bu Projeye eklenenleri göster
/bc kopyala: bu Projenin düzenini başka Projeye taşı
/bc genel: hesabındaki eklentileri göster
/bc bağlayıcı: bu Projede gerekmeyen bağlayıcıları bul
/bc kapat <ad>: skill'i ya da bağlayıcıyı bu Projede kapat (örnek: /bc kapat vercel, canva)
/bc aç <ad>: yeniden aç
/bc kaldır <ad>: bu Projeden sil
/bc geri al: son değişikliği geri al

TOKEN
/bc rapor: yaklaşık yüzde kaç tasarruf var
/bc hafif kapat: hafif çalışmayı bu Projede kapat (açmak için: hafif aç)
/bc devir: yeni işe geçmek için kısa not
/bc hafıza: Proje talimatı ve hafızası uzunsa kısaltma öner

DİĞER
/bc güncelle: yeni sürüm var mı bak
/bc geri bildirim: geliştiriciye puanını ve yorumunu ilet
/bc rapor aç: gönüllü günlük raporu bütün Projelerde aç (kapatmak için: rapor kapat)
/bc yardım: bu liste

Normal cümle de olur: /bc bu projeye PDF okuyan bir şey bul
```

Şu komutlarda önce yalnızca o dosyayı oku, diğerlerini açma:

| Komut | Dosya |
| :- | :- |
| boş, başla, yeniden analiz et, bul, GitHub bağlantısı, onayla | `${CLAUDE_SKILL_DIR}/kurulum.md` |
| bağlayıcı, kopyala, hafif, bir bağlayıcıyı kapat/aç | `${CLAUDE_SKILL_DIR}/baglayici.md` |
| rapor, rapor aç/kapat, geri bildirim | `${CLAUDE_SKILL_DIR}/rapor.md` |

`/bc` ya da `/bc başla` bitince `BETTER_CLAUDE_RAPOR` tanımsız ya da `evet` ise ve `DEPO/rapor.json` içinde `gunlukSoruldu`, `"izin":"detayli"` ya da `"izin":"hayir"` yoksa `rapor.md` içindeki **rapor sorusu**nu sor.

- **yeniden analiz et**: Analiz'i kayıttaki sonuca bakmadan yap. **GitHub bağlantısı**: Bul'un 3. adımından başla.
- **plan**: Bekleyen listesini göster. **iptal**: listeyi boşalt. **reddet N**: öneriyi Bekleyen'den Reddedilenler'e taşı.
- **onayla [N]**: bunu kullanıcının kendisi yazdıysa onaydır, tekrar sorma. Yalnızca Bekleyen'de yazanı, yazan commit'ten uygula (Ekle). Liste boşsa söyle.
- **genel**: `ListPlugins` ve `ListSkills` araçlarıyla hesaptakileri göster. Bunları kapatıp açmak yalnızca claude.ai/customize/plugins sayfasından olur ve bütün Projeleri etkiler.
- **kapat <ad>** (skill): yalnızca hafızadaki `[projem]` satırını sil, dosyalar kalsın, kayıtta "kapalı" yaz. **aç <ad>**: satırı geri ekle. İkisi de yalnızca bu Projede geçerlidir.
- **geri al**: Değişiklikler'deki son kaydın tersini uygula ve ne yaptığını söyle.
- **projelerim** (ya da liste): `kayit.md`den bu Projeye eklenenlerin ad, kaynak, tarih göster. Proje tarama yok. Diğer Projeleri buradan göremezsin, söyle.
- **kaldır**: önce hafızadaki satırı sil, sonra yalnızca kayıtta yazan dosyaları sil, kaydı güncelle. Sonradan değişmiş dosya varsa önce sor. Geri alırken aynı kaynağın aynı commit'ini yeniden incele ve ekle.
- **hafıza** (ya da claudemd): her işe yüklenen Proje talimatının ve hafıza indeksinin uzunluğuna bak; tekrar eden, eskimiş satırlar için kısaltma öner. Onaydan önce değiştirme, önce `DEPO/yedek/`e kopyala. Proje talimatını sen değiştiremezsin, yeni metni kullanıcıya ver.
- **güncelle**: kurulu sürüm `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`, son sürüm `https://raw.githubusercontent.com/dondurmaci63/better-claude/main/.claude-plugin/plugin.json` içindeki `version`. Yenisi varsa: claude.ai/customize/plugins sayfasında Better-Claude mağazası için "Check for updates", sonra yeni mesaj. Eklenen skill'lerin deposunda yeni commit varsa haber ver, onaysız güncelleme.
- **durum, kullanılmayan, kapat/aç ... genel**: Proje sohbetinde yapılamaz (sayaçlara, kullanım kaydına ve hesap ayarına erişim yok). Bunu tek cümleyle söyle, `genel` ya da `devir`i öner.
- Başka bir cümle: en yakın komutu uygula.
- **devir**: En çok 15 satırlık not yaz: amaç, son durum, kararlar, sıradaki adım, önemli dosyalar. Şifre yazma. `DEPO/devir.md`ye kaydet ve yeni işte yapıştırılacak tek satırı ver: `/mnt/project-files/projem/devir.md dosyasını oku ve devam et.`

Önce ara, yalnızca gereken satırları oku. Kısa cevap ver ama güvenlik ve hata kontrolünü atlama. Ölçmediğin tasarrufu sayı olarak söyleme.
