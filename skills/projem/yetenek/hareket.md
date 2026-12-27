# Hareketli video

Sıfırdan video, açılış, hareketli yazı, sayaç, ürün tanıtımı: HTML yazıp HyperFrames ile MP4'e çevir (Apache-2.0, bilgisayarda çalışır, hesap ve ücret istemez). Projede zaten Remotion varsa onu kullan. Fikir ve metin `video.md`, elde olan videoyu kesmek `kurgu.md`.

Gerekenler: Node 22.19+, FFmpeg, Chrome. Eksik varsa kurmadan önce sor. İlk çalıştırma `npx` ile paketi indirir; bunu bir kez söyle.

1. **Başla**: `export HYPERFRAMES_NO_TELEMETRY=1`, sonra `npx -y hyperframes init <ad> --non-interactive --example blank --resolution portrait --skip-skills` (yatay: `landscape`, kare: `square`).
2. **Sahne planı**: kod yazmadan önce 3-6 satır: saniye, ekrandaki yazı, hareket. Renk ve yazı tipini projeden al. Tek sahnede tek fikir.
3. **`index.html`i yaz**:
   - Kökte `data-duration` toplam saniyedir. Zamanlı her öğede `class="clip"`, `data-start`, `data-duration` olsun.
   - Hareketi yalnızca hazır GSAP çizelgesine ekle: `tl.fromTo("#baslik",{y:60},{y:0,duration:0.5,ease:"power3.out"},0)`. Çizelge `paused: true` kalsın, `window.__timelines["main"]` adı kökteki `data-composition-id` ile aynı olsun.
   - `Date.now()`, `Math.random()` ve internetten veri yok; her çıktı aynı olmalı.
   - İlk karede başlık görünsün, boş kare kapak resmi olur. Telefon için yazı 1080 genişlikte en az 60 px; altta ve üstte 250 px boş kalsın.
   - GSAP adresi (`cdn.jsdelivr.net`) kapalıysa: `npm pack gsap@<sayfadaki sürüm>`, içinden `dist/gsap.min.js`i yanına koy, `src`yi değiştir.
4. **Denetle ve bak**: `npx hyperframes check` hatasız olsun. Sonra `npx hyperframes snapshot --at 0,1.5,3` ile kareleri aç, kendin gör: taşma, Türkçe harf, okunurluk.
5. **Çıkar**: önce `npx hyperframes render -q draft -o taslak.mp4`; beğenilince `-q high -o son.mp4`. Çıktıyı `2>&1 | tail -5` ile kısalt, `ffprobe` ile süreyi ve boyutu denetle.

**Çekilmiş videonun üstüne yazı**: `html, body` zeminini `transparent` yap, `render --format mov -o yazi.mov`, sonra:
`ffmpeg -v error -y -i video.mp4 -i yazi.mov -filter_complex "[0:v][1:v]overlay=eof_action=pass[v]" -map "[v]" -map 0:a? -c:v libx264 -crf 20 -pix_fmt yuv420p ustu.mp4`

Müzik ve ses `kurgu.md`deki komutlarla eklenir. `share`, `publish` ve `cloud` videoyu dışarı yükler: kullanıcı istemeden çalıştırma.
