# token-yardimcisi

Claude Code için tek tuşlu yardımcı. Mesaj kutusunun üstünde **Projemi analiz et** tuşu ve sohbet doluluğu / kalan limit sayacı gösterir.

## Ne yapar
- Projeyi yapay zekâ kullanmadan, dosya adlarından tanır (.env ve şifre dosyalarını okumaz). Proje değişmediyse tekrar analiz etmez.
- Eksik ihtiyaç varsa en fazla 3 öneri gösterir: önce resmi mağaza, sonra Anthropic'in skill deposu, sonra GitHub. Her öneride kaynak, lisans, son güncelleme ve tahmini sabit token maliyeti yazar; GitHub kodunu kurmadan önce inceler.
- Tek onayla kurar; kurulanlar SADECE açık projeye özeldir (local kapsam / proje .claude/skills).
- Projelerim ekranı, genel eklentileri kapatma (silmeden), her değişiklikten önce yedek ve "Geri al".
- Her sohbete ~155 token'lık sabit tasarruf talimatı ekler; büyük sohbette bir kez uyarır ve "Devir notu hazırla" tuşu sunar.
- Ajan kuralları: 3'ten fazlası için sorar, ajanlara ucuz model seçer, limit azaldıysa yeni ajan açmaz, iki ajanın aynı dosyaya yazmasını engeller.

## Kullanım
- Tuş: **Projemi analiz et** → panelde **Onayla ve uygula**.
- Komut: `/tasarruf`, `/tasarruf projelerim`, `/tasarruf onayla`, `/tasarruf geri al`, `/tasarruf devir`, ya da `/tasarruf bu projeye PDF okuyan bir eklenti bul`.
- Normal cümle de olur: "kullanmadıklarımı kapat", "projelerimi göster".

## Kurulum
Bu klasörü `~/.claude/skills/token-yardimcisi` içine koyun; Claude Code her açılışta kendiliğinden yükler.

## Kaldırma
`~/.claude/skills/token-yardimcisi` klasörünü silin. Kayıtlar ve yedekler `~/.claude/token-yardimcisi` içindedir; istenirse o da silinebilir.
