# Video kurgu

Elde video ya da ses varken: kes, dikey yap, altyazı ekle, sesi düzelt. Fikir ve senaryo için `video.md`. Asıl dosyanın üstüne yazma; her adım yeni dosya üretsin, kullanılan komutları `kurgu.sh`de topla ki yeniden çalışsın.

Önce bak: `ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate:format=duration -of json girdi.mp4`. FFmpeg yoksa kurmadan önce sor. Önce 10 saniyelik parçada dene, beğenilince tamamını çıkar. Çıktı uzunsa `-v error` kullan.

- **Kes** (kareye tam): `ffmpeg -v error -y -ss 12.5 -to 40 -i girdi.mp4 -c:v libx264 -crf 18 -c:a aac kesik.mp4`
- **Dikey, ortadan kırp**: `-vf "crop=ih*9/16:ih,scale=1080:1920,setsar=1"`; konuşan ortada değilse `crop=ih*9/16:ih:X:0`
- **Dikey, bulanık zemin** (kenar kaybolmaz): `-filter_complex "[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20[z];[b]scale=1080:-2[o];[z][o]overlay=(W-w)/2:(H-h)/2,setsar=1[v]" -map "[v]" -map 0:a?`
- **Sessiz yerleri bul**: `ffmpeg -hide_banner -i girdi.mp4 -af silencedetect=n=-35dB:d=0.6 -f null - 2>&1 | grep silence_`; kesim listesini göster, sonra kes, her kesimin iki yanında 0,1 sn bırak.
- **Birleştir** (aynı boyut ve kodekte): `liste.txt` içine `file 'a.mp4'` satırları, `ffmpeg -v error -y -f concat -safe 0 -i liste.txt -c copy hepsi.mp4`
- **Yazıya dök**: `faster-whisper` ya da `whisper`, söz zamanlarıyla (`word_timestamps=True`), dili belirt (`tr`). Özel adları elle düzelt. Satırı 3-5 sözcükte böl, `.srt` yaz.
- **Altyazıyı göm**: `-vf "subtitles=alt.srt:force_style='FontName=Arial,FontSize=14,Bold=1,Outline=2,Alignment=2,MarginV=60'"`
- **Ses düzeyi**: `-af loudnorm=I=-14:TP=-1.5:LRA=11`. Müziği konuşmanın altında tut: `-filter_complex "[1:a]volume=0.12[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[s]" -map 0:v -map "[s]"`
- **Son çıktı**: `-c:v libx264 -crf 20 -pix_fmt yuv420p -r 30 -c:a aac -b:a 160k -movflags +faststart`

**Yazı ve hareket** (başlık, sayaç, animasyon): HTML ile yapıp videoya çeviren HyperFrames (`npx hyperframes init`, `preview`, `render`) ya da projede React varsa Remotion. Kurmadan önce sor, lisansına bak.

**Kendin bak**: `ffmpeg -v error -y -i son.mp4 -vf "fps=1/3,scale=270:-2,tile=5x2" -frames:v 1 bak.png` ile tek resimde kareleri gör; yazı taşıyor mu, ilk kare boş mu. Süreyi, boyutu ve sesin varlığını `ffprobe` ile denetle.

Başkasının videosunu, müziğini ya da sesini kullanmadan önce hakkı var mı sor. Kişinin yüzünü ya da sesini izinsiz taklit etme.
