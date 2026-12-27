# Harita

Kod projesinin kısa haritasını çıkarır; sonraki işler bütün dosyaları açmak yerine önce buna bakar. Betik yapay zekâ kullanmaz ve kodu çalıştırmaz.

Proje sohbetinde 40 ve üzeri kod dosyası olan depoların haritası her iş başında arka planda kendiliğinden yazılır (`hafif` kapalı değilse) ve commit değişince yenilenir. `DEPO/harita-<depo adı>.md` varsa ve commit güncelse 3. adımdan başla.

1. Kod klasörünü bul (Proje sohbetinde kopyalanmış depo). 40'tan az kod dosyası varsa "küçük proje, arama yeterli, haritaya gerek yok" de ve dur; kullanıcı yine de isterse devam et.
2. Hedef: Proje sohbetinde `DEPO/harita-<depo adı>.md`, Code'da projenin içinde `.claude/harita.md`.
   `python3 "${CLAUDE_SKILL_DIR}/harita.py" <kod klasörü> <hedef>`
   Python yoksa bunu söyle ve dur; dosyaları okuyarak harita çıkarma, pahalı olur.
3. Çıktının yalnızca ilk 40 satırına bak. Çok kullanılan dosyalardan ne işe yaradığını kesin bildiğin en çok 10 tanesinin yanına kısa açıklama ekle; bunun için yeni dosya okuma.
4. Code'da CLAUDE.md'ye haritanın yerini yazan tek satır eklemeyi öner, onaysız ekleme. Proje sohbetinde satır gerekmez; eklenti yerini zaten söyler.
5. `kayit.md`de Değişiklikler'e yaz (Proje sohbeti). Kullanıcıya dosya sayısını, haritanın yaklaşık token'ını (karakter / 4, "tahmini") ve yerini söyle.

**Bağ sorusu** ("bunu kim kullanıyor", "değişirse ne bozulur", "bu ikisi nasıl bağlı"): haritaya gerek yok, her boyda projede çalışır ve hep güncel koda bakar:
`python3 "${CLAUDE_SKILL_DIR}/harita.py" <kod klasörü> --bag <dosya ya da ad> [ikincisi]`
Yalnızca import bağlarını görür; çalışırken kurulan bağları (metinle çağırma, ayar dosyası) göremez.

**Kullanırken**: harita yön gösterir, kanıt değildir. Önce haritada Grep, sonra gerçek dosyada yalnızca gereken satırlar. Başlıktaki commit eskiyse ve aradığın yoksa betiği yeniden çalıştır; elle yazılan açıklamalar korunur.
**harita sil**: harita dosyasını (ve eski sürümün hafıza satırını) sil. Kendiliğinden yeniden yazılmasın istenirse `/bc kapat hafif` gerekir; söyle.
