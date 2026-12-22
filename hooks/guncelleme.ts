// Açılışta güncelleme kontrolü. Yapay zekâ kullanmaz ve hiçbir şey kurmaz:
// GitHub'dan küçük dosyalar okur, yenisi varsa haber verir.
import type { EngineInterface } from 'claude-code'
import { gunFarki, simdi, MOD } from './ortak'
import { durumGuncelle, durumOku, projeOku } from './kayit'
import { adresCoz, depoBilgisi } from './github'
import { claudeVar, eklentileriListele } from './ayar'

type $ = EngineInterface

const DEPO = 'dondurmaci63/better-claude'
const SURUM_URL = `https://raw.githubusercontent.com/${DEPO}/main/.claude-plugin/plugin.json`

/** a, b'den yeni mi? Sadece "1.2.3" biçimi; anlaşılmayan sürüm yeni sayılmaz. */
export function yeniMi(a: string, b: string): boolean {
  const coz = (s: string) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(s.trim())?.slice(1).map(Number)
  const x = coz(a)
  const y = coz(b)
  if (!x || !y) return false
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i]! > y[i]!
  return false
}

async function kuruluSurum($: $): Promise<string> {
  return (JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`)) as { version: string }).version
}

/** Bu eklentinin yeni sürümü varsa onu, yoksa null döndürür. Ulaşılamazsa hata fırlatır. */
export async function kendiGuncellemem($: $): Promise<{ kurulu: string; yeni: string | null }> {
  const kurulu = await kuruluSurum($)
  const r = await $.http.fetch(SURUM_URL, { timeoutMs: 8000 })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const uzak = String((JSON.parse(r.text) as { version?: unknown }).version ?? '')
  return { kurulu, yeni: yeniMi(uzak, kurulu) ? uzak : null }
}

/** Bu projeye kurulan skill'lerin deposu kurulumdan sonra güncellenmiş mi? */
export async function skillGuncellemeleri($: $, proje: string): Promise<string[]> {
  const satir: string[] = []
  const p = await projeOku($, proje)
  for (const k of p.kurulanlar.filter(x => x.tur === 'skill').slice(0, 5)) {
    const a = adresCoz(k.kaynak)
    const kurulan = /\((\d{4}-\d{2}-\d{2})\)/.exec(k.surum)?.[1]
    if (!a || !kurulan) continue
    const b = await depoBilgisi($, a)
    if (b.guncelleme !== 'bilinmiyor' && b.guncelleme > kurulan) {
      satir.push(`🔔 ${k.ad} skill'inin deposu güncellenmiş (${b.guncelleme}). Onayın olmadan kurmam.`)
    }
  }
  return satir
}

/**
 * Her açılışta çalışır. Eklentinin kendisi her seferinde, projeye kurulan
 * skill'ler GitHub'ın arama sınırına takılmamak için günde bir kez kontrol edilir.
 */
export async function acilisKontrolu($: $, proje: string): Promise<{ yeni: string | null; mesajlar: string[] }> {
  const mesajlar: string[] = []
  let yeni: string | null = null
  try {
    yeni = (await kendiGuncellemem($)).yeni
    if (yeni) mesajlar.push(`Better-Claude ${yeni} çıktı. Güncellemek için: /bc güncelle`)
  } catch {
    /* internet yok ya da GitHub yanıt vermedi: sessizce geç */
  }
  const d = await durumOku($)
  if (gunFarki(d.skillKontrol?.[proje]) >= 1) {
    const s = await skillGuncellemeleri($, proje)
    mesajlar.push(...s)
    await durumGuncelle($, x => {
      // Küçük tut: 30 günden eski proje kayıtlarını at.
      const eski = Object.entries(x.skillKontrol ?? {}).filter(([, t]) => gunFarki(t) < 30)
      x.skillKontrol = { ...Object.fromEntries(eski), [proje]: simdi() }
    })
  }
  return { yeni, mesajlar }
}

/** "/bc güncelle": kullanıcının yazdığı komut onay sayılır. */
export async function guncelle($: $, proje: string): Promise<string> {
  let s: { kurulu: string; yeni: string | null }
  try {
    s = await kendiGuncellemem($)
  } catch {
    return 'Güncelleme kontrol edilemedi: GitHub’a ulaşamadım. Biraz sonra tekrar dene.'
  }
  if (!s.yeni) return `Better-Claude güncel (${s.kurulu}).`
  const kayit = (await eklentileriListele($, proje)).liste.find(e => e.id === `${MOD}@${MOD}` && (e.kapsam !== 'local' || e.proje === proje))
  if (kayit && (await claudeVar($))) {
    const calistir = (argv: string[]) => $.process.run(['claude', 'plugin', ...argv], { cwd: proje, timeoutMs: 120_000 })
    const m = await calistir(['marketplace', 'update', MOD])
    const g = m.exitCode === 0 ? await calistir(['update', kayit.id, '--scope', kayit.kapsam]) : m
    return g.exitCode === 0
      ? `✅ Better-Claude ${s.yeni} kuruldu. Yeni bir sohbet açınca çalışır.`
      : `❌ Güncellenemedi, eski sürüm çalışmaya devam ediyor: ${(g.stdout + g.stderr).trim().slice(-200)}`
  }
  return [
    `Better-Claude ${s.yeni} hazır (sende ${s.kurulu} var).`,
    'Hesabından kurduğun için buradan güncelleyemem. claude.ai/customize/plugins sayfasında Better-Claude mağazası için "Check for updates" seç, sonra yeni sohbet aç.',
    `Zip ile yüklediysen önce o kopyayı kaldır, sonra Add > Add marketplace ile ${DEPO} ekle.`,
  ].join('\n')
}
