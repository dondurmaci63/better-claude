# Hata bulma

Önce hatayı istediğin an gösterebilen **tek bir komut** kur. O yoksa tahmin etme, düzeltme yazma.

1. **Göster**: hata yazısını sonuna kadar oku (dosya, satır, kod). Kullanıcının gördüğü belirtiyi yakalayan komutu kur; sırayla dene: var olan test, istek (curl), örnek girdiyle komut, tarayıcı betiği (`test.md`), kaydedilmiş gerçek veri, küçük bağımsız betik. Çalıştır ve kırmızı olduğunu gör. Yanındaki başka bir hata değil, **o** hata olsun.
2. **Hızlandır**: saniyeler sürsün, her seferinde aynı sonucu versin (saati, rastgeleliği, ağı sabitle). Ara sıra çıkan hatayı 100 kez döndürerek sıklaştır.
3. **Küçült**: girdiyi, ayarı, adımı tek tek çıkar; hata sürüyorsa çıkarılmış kalsın.
4. **Yerini bul**: son değişikliklere bak (`git log`, `git diff`; iki hâl arasındaysa `git bisect`). Çok parçalı sistemde her sınıra giren ve çıkanı yazdır, bir kez çalıştır: hangi sınırda bozuluyor? Kötü değeri geriye doğru izle, doğduğu yere kadar.
5. **Tahmin et**: 3 olası neden yaz, en olasıdan başla. Her biri için "doğruysa şunu görürüm" de ve tek değişiklikle dene. Tutmazsa değişikliği geri al, üst üste ekleme.
6. **Düzelt**: belirtiyi değil nedeni. Aynı yolu kullanan başka yer var mı, bak. Hatayı yakalayan testi kalıcı ekle.
7. **Kanıtla**: 1. adımdaki komut artık yeşil, diğer testler bozulmadı, geçici yazdırmalar silindi.

Üç düzeltme tutmadıysa dur: sorun büyük ihtimalle tasarımda. Ne denediğini ve ne öğrendiğini yaz, yeni düzeltme deneme. Hatayı gösteremiyorsan söyle ve ne gerektiğini iste (ekran kaydı, kayıt dosyası, erişim). Çıktılarda şifre ve anahtar görürsen `<REDACTED>` yaz.
