# Google'da bulunma

Sırayla bak; üstteki bozuksa alttaki işe yaramaz. Söylediğin her şeyi sayfada gör, tahminle yazma.

1. **Bulunabiliyor mu**: `robots.txt` engelliyor mu, `sitemap.xml` var mı ve yalnızca açılan sayfaları mı içeriyor, sayfada `noindex` kalmış mı, `canonical` doğru adresi mi gösteriyor, http/https ve www tek adrese gidiyor mu, 404 ve zincir yönlendirme var mı.
2. **Hızlı ve telefona uygun mu**: LCP 2,5 sn, INP 200 ms, CLS 0,1 altında mı (gerçek ölçüm yoksa Lighthouse, "laboratuvar ölçümü" diye yaz). İçerik JavaScript kapalıyken de geliyor mu.
3. **Sayfa neyi anlatıyor**: her sayfaya tek konu. `title` benzersiz, konu başta, yaklaşık 60 harf; `description` tıklatacak bir özet; tek `h1`, sıralı başlıklar; görsellerde `alt`; ilgili sayfalara açıklayıcı bağlantı.
4. **İçerik iyi mi**: arayanın sorusunu ilk paragrafta cevaplıyor mu; kendi deneyimi, örneği, verisi var mı; ince ve birbirinin aynısı sayfalar birleştirilmeli mi; yazan ve tarih belli mi.
5. **Birden çok dil** varsa: her dilin kendi adresi, karşılıklı `hreflang`, her sayfa kendini `canonical` göstersin.

Yapısal veri (JSON-LD) çoğu sitede JavaScript ile eklenir: ham HTML'de yoksa "yok" deme, tarayıcıda açılmış hâline bak.

**Yaz**: her bulgu için sorun, kanıt (adres ya da satır), etkisi (yüksek, orta, düşük), en küçük çözüm. En çok 10 bulgu, etkisi yüksek olan önce. Sıralama ya da trafik sözü verme.
