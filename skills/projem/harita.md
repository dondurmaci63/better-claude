# Harita

Kod projesinin kısa haritasını çıkarır; sonraki işler bütün dosyaları açmak yerine önce buna bakar. Betik yapay zekâ kullanmaz ve kodu çalıştırmaz.

1. Kod klasörünü bul (Proje sohbetinde kopyalanmış depo). 40'tan az kod dosyası varsa "küçük proje, arama yeterli, haritaya gerek yok" de ve dur; kullanıcı yine de isterse devam et.
2. Hedef: Proje sohbetinde `DEPO/harita-<depo adı>.md`, Code'da projenin içinde `.claude/harita.md`.
   `python3 "${CLAUDE_SKILL_DIR}/harita.py" <kod klasörü> <hedef>`
   Python yoksa bunu söyle ve dur; dosyaları okuyarak harita çıkarma, pahalı olur.
3. Çıktının yalnızca ilk 40 satırına bak. Çok kullanılan dosyalardan ne işe yaradığını kesin bildiğin en çok 10 tanesinin yanına kısa açıklama ekle; bunun için yeni dosya okuma.
4. Proje sohbetinde hafıza indeksine (`MEMORY.md`) bir kez şu satırı ekle, diğer satırlara dokunma:
   `- [projem] <depo> kodunda yer ararken önce /mnt/project-files/projem/harita-<depo>.md içinde Grep yap.`
   Code'da CLAUDE.md'ye benzer satır eklemeyi öner, onaysız ekleme.
5. `kayit.md`de Değişiklikler'e yaz (Proje sohbeti). Kullanıcıya dosya sayısını, haritanın yaklaşık token'ını (karakter / 4, "tahmini") ve yerini söyle.

**Kullanırken**: harita yön gösterir, kanıt değildir. Önce haritada Grep, sonra gerçek dosyada yalnızca gereken satırlar. Başlıktaki commit eskiyse ve aradığın yoksa betiği yeniden çalıştır; elle yazılan açıklamalar korunur.
**harita sil**: harita dosyasını ve hafıza satırını sil.
