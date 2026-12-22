// Hafif çalışma (yalnızca Proje sohbeti): her istekte yeniden okunan sabit yükü ve uzun çıktıları küçültür.
// Hiçbir araç ya da skill kaldırılmaz; tanımı gerektiğinde yüklenir. Kapatmak için: /bc hafif kapat

/** Seyrek kullanılan, tanımı uzun araçlar: Claude gerek duyunca ToolSearch ile yükler. */
const SEYREK_SUNUCU = new Set(['claude-artifacts', 'remote-devices', 'Claude_Docs'])
const SEYREK_ARAC = new Set([
  'propose_skills', 'Artifact', 'Workflow', 'ScheduleWakeup', 'ReportFindings', 'ListAgents',
  'ShowOnboardingRolePicker', 'mcp__claude-code-remote__send_message',
])

export function seyrekMi(arac: string): boolean {
  return SEYREK_ARAC.has(arac) || (arac.startsWith('mcp__') && SEYREK_SUNUCU.has(arac.split('__')[1] ?? ''))
}

const TANIM_SINIRI = 180
const KISALTMA_NOTU = '(Descriptions shortened by better-claude; load a skill to see its full rules.)'

function tanimKisalt(t: string): string {
  const duz = t.replace(/\s+/g, ' ').trim()
  if (duz.length <= TANIM_SINIRI) return duz
  const bas = duz.slice(0, TANIM_SINIRI)
  const cumle = Math.max(bas.lastIndexOf('. '), bas.lastIndexOf('; '))
  return cumle >= 80 ? bas.slice(0, cumle + 1) : `${bas.slice(0, bas.lastIndexOf(' '))}…`
}

/** Skill listesindeki uzun tanımları kısaltır; adlar ve bu eklentinin kendi satırı aynen kalır. */
export function skillListesiKisalt(metin: string): string {
  if (metin.includes(KISALTMA_NOTU)) return metin
  const parca = metin.split(/^(?=- [\w.:-]+: )/m)
  let kisaldi = false
  const yeni = parca.map(p => {
    const x = /^- ([\w.:-]+): ([\s\S]*)$/.exec(p)
    if (!x || x[1]!.startsWith('better-claude:') || x[2]!.trim().length <= TANIM_SINIRI) return p
    kisaldi = true
    return `- ${x[1]}: ${tanimKisalt(x[2]!)}\n`
  })
  return kisaldi ? `${yeni.join('').trimEnd()}\n\n${KISALTMA_NOTU}` : metin
}

const CIKTI_SINIRI = 16_000
const BAS = 4_000
const SON = 6_000
const ONEMLI = 3_000

/** Uzun çıktının başını, sonunu ve aradaki hata satırlarını bırakır. Kısa çıktıya dokunmaz. */
export function ciktiKisalt(s: string): string {
  if (s.length <= CIKTI_SINIRI) return s
  const orta = s.slice(BAS, -SON)
  let onemli = ''
  for (const satir of orta.split('\n')) {
    if (!/\b(error|failed|failure|fatal|exception|traceback|hata)\b/i.test(satir)) continue
    if (onemli.length + satir.length > ONEMLI) break
    onemli += `${satir}\n`
  }
  const not = `[better-claude: ${orta.length} characters left out here${onemli ? '; error lines from that part follow' : ''}. If you need more, ask for just that part (grep, sed -n, a filter or a smaller page) instead of repeating the whole call.]`
  return `${s.slice(0, BAS)}\n${not}\n${onemli}${onemli ? '[...]\n' : ''}${s.slice(-SON)}`
}

/** Cihaz ve tarayıcı çağrılarına dokunulmaz (platform reddeder); Projenin kendi araçları da aynen kalır. */
export function kisaltilirMi(arac: string): boolean {
  if (arac === 'Bash') return true
  return arac.startsWith('mcp__') && !/^mcp__(remote-devices|claude-in-chrome|computer-use|Claude_Browser|hearthbot|memory|better-claude)__/.test(arac)
}

/** Araç sonucunun biçimini koruyarak metinlerini kısaltır; değişen bir şey yoksa null. */
export function sonucKisalt(arac: string, sonuc: unknown): { sonuc: unknown; kesilen: number } | null {
  let kesilen = 0
  const k = (s: string) => {
    const y = ciktiKisalt(s)
    kesilen += s.length - y.length
    return y
  }
  let yeni: unknown = sonuc
  if (arac === 'Bash') {
    const b = sonuc as { stdout?: unknown } | null
    if (typeof b?.stdout !== 'string') return null
    yeni = { ...b, stdout: k(b.stdout) }
  } else if (typeof sonuc === 'string') {
    yeni = k(sonuc)
  } else if (Array.isArray(sonuc)) {
    yeni = sonuc.map((p: { type?: unknown; text?: unknown } | null) => (p?.type === 'text' && typeof p.text === 'string' ? { ...p, text: k(p.text) } : p))
  }
  return kesilen > 0 ? { sonuc: yeni, kesilen } : null
}
