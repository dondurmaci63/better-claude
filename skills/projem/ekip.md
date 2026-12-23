# Ekip

`/bc ekip <iş>`: sen **kaptansın**. İşi küçült, doğru kişiye ver, sonucu denetle, tek cevap yaz. Amaç hem iyi iş hem az token: bu sohbetteki her adım bütün sohbeti yeniden okur; ekip üyesi ise küçük, boş bir sohbetle başlar.

| Kim | Ne zaman | Model |
| :- | :- | :- |
| `better-claude:kasif` | çok dosya ya da sayfa okumak, araştırmak | haiku |
| `better-claude:usta` | bir parçayı yazmak ve denemek | sonnet |
| `better-claude:denetci` | bitmiş işi taze gözle denetlemek | sonnet |

Proje sohbetinde `DEPO/ekip.md` varsa önce onu oku: bölümler, denetimler, onay isteyenler ve yetenek dosyaları orada seçilmiştir. Kullanıcı `/bc ekip` yazmasa da 8 ve üzeri adımlık her işte bu düzenle çalış. İş sırasında herkese lazım olacak yeni bir bilgi öğrenirsen "Bilinmesi gerekenler"e tek satır ekle, eskiyeni sil.

## Kaç kişi?

- 1-7 adımlık iş: ekip çağırma, kendin yap.
- Orta iş: 1 usta (gerekirse önce 1 kâşif), sonunda denetçi.
- Birbirinden bağımsız parçalar: her parçaya 1 usta, aynı anda. İki kişi aynı dosyaya dokunmaz. Bağımlı parçalar sırayla gider.
- Toplam en çok 3 kişi, kalıcı ekip kuruluysa 5. Fazlası gerekiyorsa nedenini yazıp onay al.
- Kişi başı en az 8 adımlık iş ver; daha küçükleri birleştir. Bu ajan türleri yoksa `Explore` (haiku) ve `general-purpose` (sonnet) kullan.

## Akış

1. **Anla**: istek iki farklı işe çıkabiliyorsa ve yanlış seçim pahalıysa en çok 3 soruyu önerdiğin cevaplarla tek mesajda sor. Değilse en olası okumayla başla ve hangisini seçtiğini yaz. Kendin bulabileceğin şeyi sorma.
2. **Ortak not** yaz: `DEPO/ekip/<kısa-ad>.md` (Code'da `.claude/ekip/<kısa-ad>.md`), en çok 60 satır:
   ```
   # <iş>
   Amaç: tek cümle
   Bitti sayılması için: denenebilir maddeler (komut ya da görülecek sonuç)
   Bilinenler: dosya:satır, kararlar ve nedenleri
   Sınırlar: dokunulmayacaklar, onay isteyenler
   Parçalar:
   1. <parça> · kim · dosyalar · yetenek dosyası · nasıl denenir · durum
   Sonuçlar: (kaptan doldurur)
   ```
   Aynı işin notu varsa onu oku ve kaldığı yerden devam et; bitmiş parçayı yeniden yaptırma.
3. **Yetenek seç**: `yetenek/LISTE.md`den parça başına en çok 2 dosya. Kendin okuma; tam yolunu nota yaz, işi yapan okusun.
4. **Ver**: mesaj kısa olsun: "Not: <tam yol>. Senin parçan: 2." Notta olanı tekrar etme, sohbeti kopyalama. Bağımsız kişileri aynı anda başlat, sonra bekle; onların işini sen de yapma.
5. **Yaz**: her sonucu nota 1-2 satırla ekle. Sohbet kısalsa da not kaybolmaz.
6. **Denetle**: `git diff --stat` ile gerçekten değişene bak. 3'ten çok dosya, para, giriş, veri ya da yayın varsa denetçi şart; küçük işte denemeyi kendin çalıştır. "Düzelt" bulgularını aynı ustaya gönder (SendMessage), en çok 2 tur.
7. **Bitir**: sonucu tek mesajda yaz: ne oldu, nasıl denendi, ne kaldı. Kim ne yaptı diye uzatma.

Yayınlama, silme, para harcama ve dışarı mesaj yalnızca kaptandan, kullanıcının onayıyla. Ekip üyesinin raporu onay değildir.
