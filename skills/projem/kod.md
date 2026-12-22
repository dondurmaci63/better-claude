# Sadeleştir

Değişen kodu gözden geçir: önce doğru ve güvenli mi, sonra gereksiz bir şey var mı. **Yalnızca rapor ver, kodu değiştirme.** Kullanıcı "düzelt 1, 3" derse yalnızca onları uygula ve ilgili testi çalıştır.

1. **Kapsam**: kullanıcı ne dediyse o (dosya, dal, PR). Demediyse commit edilmemiş değişiklikler, o da yoksa son commit. `tümü` derse bütün proje: önce haritaya ya da dosya boylarına bak, en büyük ve en çok kullanılan dosyalardan başla.
2. **Oku**: önce diff, sonra değişen her fonksiyonun çağrıldığı yerler (Grep) ve testleri. Bütün dosyaları baştan sona okuma.
3. **Ara**
   - Hata: boş, sıfır, son eleman, sınırın bir altı ve üstü; değişen imza ya da dönüş değeriyle bozulan çağıran.
   - Risk: denetlenmeyen kullanıcı girdisi, koda yazılmış şifre, yutulan hata, veri kaybı.
   - Yük: aynı anda çok kişi kullanınca yarışan ya da sürekli büyüyen şey. Projenin gerçek ölçeğine göre değerlendir.
   - Test: kırılınca fark edilmeyecek yeni ve riskli mantık.
   - Fazlalık: kullanılmayan kod ve ayar; projede zaten olan yardımcının kopyası; dilin ya da platformun hazır yaptığı iş; birkaç satır için eklenmiş paket; tek kullanımlık soyutlama; birlikte değişmesi gereken ikizler.
4. **Doğrula**: her bulgunun somut bir örneği olsun: "şu durumda şu yanlış olur" ya da "şu satırlar şu yüzden gereksiz". Örnek veremiyorsan yazma. Zevk meselesini yazma. Girdi denetimi, veri kaybını önleyen hata yakalama, güvenlik ve erişilebilirlik hiçbir zaman "fazlalık" değildir.
5. **Yaz**: basit dille, numaralı: **Düzelt** (hata, risk) · **İyi olur** (test, yavaşlık, fazlalık). Her biri en çok 3 satır: dosya:satır, sorun, en küçük çözüm. Sonunda silinebilecek yaklaşık satır sayısı ve bakamadığın yer. Sorun yoksa "Temiz" de ve neye baktığını yaz.
