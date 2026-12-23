# Test

**İyi test** dışarıdan görülen davranışı sınar: "geçerli sepetle ödeme olur". İçerisi baştan yazılsa bile geçer.

- Nereden sınayacağını önce seç (komut, istek, sayfa, dışa açık fonksiyon). Para, giriş, veri ve karmaşık hesap önce gelir; her şeyi sınama.
- Tek tek ilerle: testi yaz, **kırmızı olduğunu gör**, geçirecek en az kodu yaz, sonrakine geç. Hiç kırmızı olmamış test hiçbir şey kanıtlamaz.
- Beklenen değer koddan değil bağımsız yerden gelsin: elle hesap, belge, gerçek örnek.
- Yalnızca dış dünyayı taklit et (ağ, saat, ödeme) ve taklidi gerçek cevaptan al.
- Testi geçirmek için testi gevşetme, atlama, silme.

## Siteyi tarayıcıda denemek

Sunucuyu açıp hazır olunca betiği çalıştıran ve sonunda kapatan yardımcı (kodunu okuma, yeter ki çalıştır):
(`<bu klasör>`: bu dosyanın bulunduğu klasör)
`python3 "<bu klasör>/with_server.py" --server "npm run dev" --port 5173 -- python3 deneme.py`
Birden çok `--server ... --port ...` verilebilir.

Betik (Python ya da Node Playwright): sayfayı aç, sabit bekleme yerine görünmesi gereken öğeyi bekle, ekran görüntüsü al, bak; öğeyi görünen adıyla bul (`get_by_role`, `get_by_label`), tıkla, sonucu denetle. Konsol hatalarını ve başarısız istekleri de topla. 390 ve 1280 genişlikte dene. Playwright yoksa kurmadan önce sor.
