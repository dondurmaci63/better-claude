// `/bc limit`: Claude hakkı bitince aynı projede başka bir yapay zekâ ile devam.
// Hiçbir Claude ayarına dokunmaz. Projeye küçük bir başlatıcı yazar; başlatıcı adresi ve
// anahtarı yalnızca kendi açtığı pencereye verir. Anahtar sohbete, projeye ya da depoya girmez.
import type { EngineInterface } from 'claude-code'
import { birlestir, bugun, bulutMu, simdi, varMi, veriKlasoru } from './ortak'

type $ = EngineInterface

export type Saglayici = {
  kod: 'evren' | 'openrouter'
  ad: string
  adres: string
  anahtarSayfasi: string
  /** Yanlış yerin anahtarı yapıştırılırsa başka şirkete gitmesin diye bakılır. */
  onEk: string
  model: string
  kucukModel: string
  not: string
}

export const SAGLAYICILAR: Record<Saglayici['kod'], Saglayici> = {
  evren: {
    kod: 'evren',
    ad: 'EVREN',
    adres: 'https://evren-llmapi.ssyz.org.tr',
    anahtarSayfasi: 'https://evren.ssyz.org.tr/api-keys',
    onEk: 'evren_llm_',
    model: 'deepseek-v4.1-flash',
    kucukModel: 'qwen3.8-flash-next',
    not: 'EVREN yeni hesaba 100 kredi verir, kullandıkça düşer. İlk kullanımdan önce EVREN sayfasında kullanım şartlarını okuyup onaylaman gerekir.',
  },
  openrouter: {
    kod: 'openrouter',
    ad: 'OpenRouter',
    adres: 'https://openrouter.ai/api',
    anahtarSayfasi: 'https://openrouter.ai/settings/keys',
    onEk: 'sk-or-',
    model: 'z-ai/glm-5.3:free',
    kucukModel: 'nvidia/nemotron-3.5-lightning:free',
    not: 'Buradaki modeller ücretsizdir ama günlük istek sayısı azdır; küçük işlere yeter.',
  },
}

const WINDOWS_ADI = 'yedek-claude.cmd'
const DIGER_ADI = 'yedek-claude.sh'

/** Başlatıcının Claude Code'a verdiği değerler; Claude'un bütün model adları tek modele bağlanır. */
function degerler(s: Saglayici): [string, string][] {
  return [
    ['ANTHROPIC_BASE_URL', s.adres],
    ['ANTHROPIC_MODEL', s.model],
    ['ANTHROPIC_DEFAULT_FABLE_MODEL', s.model],
    ['ANTHROPIC_DEFAULT_OPUS_MODEL', s.model],
    ['ANTHROPIC_DEFAULT_SONNET_MODEL', s.model],
    ['ANTHROPIC_DEFAULT_HAIKU_MODEL', s.kucukModel],
    ['CLAUDE_CODE_SUBAGENT_MODEL', s.model],
    ['CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC', '1'],
  ]
}

/** Windows başlatıcısı. Bilerek yalnızca ASCII: cmd Türkçe harfleri bozabiliyor. */
export function windowsBetigi(s: Saglayici): string {
  return [
    '@echo off',
    'rem better-claude /bc limit. Silmek icin: /bc limit kapat',
    'setlocal EnableExtensions DisableDelayedExpansion',
    `title Yedek yapay zeka: ${s.ad}`,
    'cd /d "%~dp0.."',
    // Masaüstü uygulamasının WindowsApps içindeki "claude" kısayolu terminal sürümü değildir, atlanır.
    'set "PROGRAM=%USERPROFILE%\\.local\\bin\\claude.exe"',
    'if exist "%PROGRAM%" goto anahtar',
    'set "PROGRAM="',
    'for %%I in (claude.cmd claude.exe) do if not defined PROGRAM set "PROGRAM=%%~$PATH:I"',
    'if not defined PROGRAM goto kurulu_degil',
    'if not "%PROGRAM:WindowsApps=%"=="%PROGRAM%" goto kurulu_degil',
    ':anahtar',
    'set "KLASOR=%USERPROFILE%\\.claude\\token-yardimcisi"',
    `set "DOSYA=%KLASOR%\\limit-${s.kod}.txt"`,
    'set "ANAHTAR="',
    'if exist "%DOSYA%" set /p ANAHTAR=<"%DOSYA%"',
    'if defined ANAHTAR goto denetle',
    `echo ${s.ad} anahtarini su sayfadan al: ${s.anahtarSayfasi}`,
    'echo Buraya yapistir ve Enter tusuna bas. Bu bilgisayarda duz yazi olarak saklanir.',
    'set /p "ANAHTAR=Anahtar: "',
    'if not defined ANAHTAR goto yanlis',
    'set "ANAHTAR=%ANAHTAR: =%"',
    ':denetle',
    `if not "%ANAHTAR:~0,${s.onEk.length}%"=="${s.onEk}" goto yanlis`,
    'if not exist "%KLASOR%" mkdir "%KLASOR%"',
    '>"%DOSYA%" echo %ANAHTAR%',
    'set "ANTHROPIC_API_KEY="',
    'set "ANTHROPIC_AUTH_TOKEN=%ANAHTAR%"',
    ...degerler(s).map(([k, v]) => `set "${k}=${v}"`),
    `echo ${s.ad} ile aciliyor. Normal Claude'a donmek icin bu pencereyi kapat.`,
    'echo Bu pencerede /model yazma; secimin normal Claude ayarina kaydedilir.',
    'call "%PROGRAM%" %*',
    'echo.',
    'echo Anahtar hatasi gorduysen su dosyayi silip yeniden ac: "%DOSYA%"',
    'pause',
    'exit /b 0',
    ':yanlis',
    `echo Bu bir ${s.ad} anahtarina benzemiyor. Anahtar "${s.onEk}" ile baslar.`,
    'if exist "%DOSYA%" del "%DOSYA%"',
    'pause',
    'exit /b 1',
    ':kurulu_degil',
    'echo Bu bilgisayarda terminal icin Claude Code yok. PowerShell ac, su satiri yapistir, sonra bu dosyayi yeniden ac:',
    'echo irm https://claude.ai/install.ps1 ^| iex',
    'pause',
    'exit /b 1',
    '',
  ].join('\r\n')
}

/** macOS ve Linux başlatıcısı. */
export function digerBetik(s: Saglayici): string {
  return `#!/bin/sh
# better-claude /bc limit. Silmek için: /bc limit kapat
umask 077
cd "$(dirname "$0")/.." || exit 1
PATH="$PATH:$HOME/.local/bin"
if ! command -v claude >/dev/null 2>&1; then
  echo "Bu bilgisayarda terminal için Claude Code yok. Önce şunu çalıştır:"
  echo "curl -fsSL https://claude.ai/install.sh | bash"
  exit 1
fi
klasor="$HOME/.claude/token-yardimcisi"
dosya="$klasor/limit-${s.kod}.txt"
anahtar=""
[ -f "$dosya" ] && anahtar=$(cat "$dosya")
if [ -z "$anahtar" ]; then
  echo "${s.ad} anahtarını şu sayfadan al: ${s.anahtarSayfasi}"
  echo "Bu bilgisayarda düz yazı olarak saklanır."
  printf 'Anahtar (yazarken görünmez): '
  stty -echo 2>/dev/null
  read -r anahtar
  stty echo 2>/dev/null
  echo
  anahtar=$(printf %s "$anahtar" | tr -d '[:space:]')
fi
case "$anahtar" in
  ${s.onEk}*) ;;
  *) rm -f "$dosya"; echo "Bu bir ${s.ad} anahtarına benzemiyor. Anahtar \\"${s.onEk}\\" ile başlar."; exit 1 ;;
esac
mkdir -p "$klasor"
printf '%s\\n' "$anahtar" > "$dosya"
unset ANTHROPIC_API_KEY
export ANTHROPIC_AUTH_TOKEN="$anahtar"
${degerler(s).map(([k, v]) => `export ${k}="${v}"`).join('\n')}
echo "${s.ad} ile açılıyor. Normal Claude'a dönmek için çık."
echo "Burada /model yazma; seçimin normal Claude ayarına kaydedilir. Anahtar hatasında şu dosyayı sil: $dosya"
exec claude "$@"
`
}

/** Hak bitmişken model özet çıkaramaz; son mesajları olduğu gibi (şifreler gizlenerek) kaydeder. */
async function sonMesajlariKaydet($: $, proje: string): Promise<string | null> {
  const satirlar = (await $.session.messages())
    .slice(-40)
    .map(m => `${m.role}: ${m.text}`)
    .join('\n')
    .slice(-12_000)
  if (!satirlar.trim()) return null
  const yol = birlestir(await veriKlasoru($), 'devir', `${bugun()}-limit-${Date.now().toString(36)}.md`)
  await $.fs.write(yol, `# Son konuşma (${simdi()})\nProje: ${proje}\n\n${await $.session.redact(satirlar)}\n`)
  return yol
}

export async function limitKomutu($: $, proje: string, istek: string): Promise<string> {
  const klasor = birlestir(proje, '.claude')
  if (/^(kapat|sil)$/.test(istek)) {
    let silindi = false
    for (const a of [WINDOWS_ADI, DIGER_ADI]) {
      const yol = birlestir(klasor, a)
      if (!(await varMi($, yol))) continue
      await $.fs.remove(yol)
      silindi = true
    }
    return silindi
      ? 'Yedek yapay zekâ bu projeden kaldırıldı. Anahtarın bilgisayarında duruyor; onu da silmek istersen: .claude/token-yardimcisi klasöründeki limit-*.txt dosyaları (kullanıcı klasöründe).'
      : 'Bu projede yedek yapay zekâ kurulu değil.'
  }
  if (istek !== '' && istek !== 'evren' && istek !== 'openrouter') {
    return 'Kullanım: /bc limit (EVREN), /bc limit openrouter, /bc limit kapat'
  }
  if (await bulutMu($)) return 'Bu sohbet bulutta çalışıyor; başka yapay zekâya buradan geçilemez. Projeyi bilgisayarında açıp orada /bc limit yaz.'
  const s = SAGLAYICILAR[istek === 'openrouter' ? 'openrouter' : 'evren']
  const windows = (await $.env.get('OS')) === 'Windows_NT'
  const yol = birlestir(klasor, windows ? WINDOWS_ADI : DIGER_ADI)
  await $.fs.write(yol, windows ? windowsBetigi(s) : digerBetik(s))
  const not = await sonMesajlariKaydet($, proje).catch(() => null)
  return [
    `✅ ${s.ad} bu proje için hazır (model: ${s.model}). Başka projelere ve normal Claude'a dokunmadım.`,
    windows
      ? `1. Şu yolu Dosya Gezgini'nin adres çubuğuna yapıştırıp Enter'a bas:\n${yol.replace(/\//g, '\\')}`
      : `1. Terminalde şunu çalıştır:\nsh "${yol}"`,
    `2. İlk açılışta anahtarını o pencereye yapıştır (buraya yazma). Anahtar sayfası: ${s.anahtarSayfasi}`,
    not ? `3. Kaldığın yerden sürmek için açılan pencereye yapıştır:\n${not} dosyasını oku ve kaldığımız yerden devam et.` : '',
    `${s.not} O pencerede yazdıkların ve okunan dosyalar ${s.ad} sunucusuna gider. Kaldırmak için: /bc limit kapat`,
  ].filter(Boolean).join('\n\n')
}
