# Değişiklikler

## 1.1.0

- Düzeltme: eklentinin adı `better-claude` olunca kod eski adı (`token-yardimcisi`) kullanmaya devam ediyordu. Sayaçlar, panel ve Claude'un çağırdığı araçlar artık doğru ada bağlı. Eski kayıtlar korunur.
- Düzeltme: eklenti yeni adıyla kendini kapatabiliyordu; artık kapatmaz.
- Güvenlik: indirilen bir skill kendi klasörünün dışına dosya yazamaz.
- Düzeltme: "Geri al" başka bir projede yapılan değişikliği geri alabiliyordu; artık yalnızca seçilen projeyi (ve genel ayarları) etkiler.
- Düzeltme: internet yokken yapılan analiz "eksik yok" diye saklanıyordu; artık yeniden denenir.
- Düzeltme: tamamen kaldırılan eklenti "Projelerim" listesinde kalıyordu.
- Düzeltme: klasör içinden kurulan skill'lerin güncelleme kontrolü çalışmıyordu.
- Yeni: her açılışta güncelleme kontrolü ve `/bc güncelle`. Haber verir, kendiliğinden kurmaz.
- Değişti: komut artık `/tasarruf` değil `/bc`.
- Yeni: her özelliğin komutu var; liste için `/bc yardım`. Eklentiler kısa adıyla da yazılabilir.
- Yeni: Proje sohbetleri için `/bc` desteği (`projem` skill'i).
- Yeni: GitHub'dan kurulum (`marketplace.json`).

## 1.0.0

- İlk sürüm.
