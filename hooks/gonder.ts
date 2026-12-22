// Gönüllü otomatik rapor. Kullanıcı açıkça "evet" demeden hiçbir şey gönderilmez;
// sonra en çok haftada bir, yalnızca aşağıdaki alanlar gider (README > Geri bildirim).
import type { EngineInterface } from 'claude-code'
import { BAGLAYICI_DOSYASI, baglayiciAyari } from './baglayici'
import { gunFarki, projeSohbetiMi, simdi, ustKlasor } from './ortak'
import { durumGuncelle, durumOku, projeOku } from './kayit'
import { tasarrufOlc } from './islemler'

type $ = EngineInterface

/** Raporların toplandığı Firebase projesi. Gizli değildir; koruma firebase/firestore.rules içindedir. */
export const FIREBASE_PROJESI = 'better-claude-rapor'
const ARALIK_GUN = 7

export type Rapor = {
  surum: string
  yer: 'code' | 'proje'
  tur: 'otomatik' | 'bildirim'
  olcum: number
  eklenti: number
  skill: number
  kapali: number
  yuzde?: number
  puan?: number
  yorum?: string
}

export const RAPOR_SORUSU =
  '📮 Geliştirmeye yardım etmek ister misin? "Evet" dersen haftada en çok bir kez şunlar kendiliğinden gönderilir: eklenti sürümü, Proje/Code bilgisi, tahmini tasarruf yüzdesi ve ölçüm sayısı, kurulan eklenti/skill ve kapatılan bağlayıcı sayısı. Geri bildirim yazarsan puanın ve yorumun da gider. Proje, dosya, hesap adı ve sohbet içeriği gitmez.\nAçmak için: /bc rapor aç · İstediğin an kapatmak için: /bc rapor kapat'

type Izin = { izin?: 'evet' | 'hayir'; son?: string; bekleyen?: { puan?: number; yorum?: string } }

/**
 * Bulut ortamındaki değişken (evet | hayir): aynı ortamı kullanan bütün Projelerde geçerli tek izin.
 * Kullanıcı onay kartıyla ekler; Projenin ya da bilgisayarın kendi ayarı varsa o önce gelir.
 */
async function ortakIzin($: $): Promise<string | undefined> {
  return $.env.get('BETTER_CLAUDE_RAPOR')
}

const PROJE_IZIN = `${ustKlasor(BAGLAYICI_DOSYASI)}/rapor.json`

/** Firestore'un beklediği biçim. */
export function belge(r: Rapor): string {
  const alan = (v: string | number) => (typeof v === 'string' ? { stringValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  return JSON.stringify({ fields: Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined).map(([k, v]) => [k, alan(v as string | number)])) })
}

async function yolla($: $, r: Rapor): Promise<boolean> {
  if (!FIREBASE_PROJESI) return false
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJESI}/databases/(default)/documents/raporlar`
  const y = await $.http.fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: belge(r), timeoutMs: 8000 })
  return y.ok
}

async function surum($: $): Promise<string> {
  return (JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`)) as { version: string }).version
}

function geriBildirim(b: { puan?: unknown; yorum?: unknown } | undefined): Pick<Rapor, 'puan' | 'yorum'> {
  const puan = Number.isInteger(b?.puan) && Number(b!.puan) >= 1 && Number(b!.puan) <= 5 ? Number(b!.puan) : undefined
  const yorum = typeof b?.yorum === 'string' && b.yorum.trim() ? b.yorum.trim().slice(0, 500) : undefined
  return { puan, yorum }
}

// ---- Code sekmesi --------------------------------------------------------

export async function izinAyarla($: $, acik: boolean): Promise<string> {
  await durumGuncelle($, d => void (d.raporIzni = acik ? 'evet' : 'hayir'))
  return acik ? '✅ Otomatik rapor açık. Teşekkürler! Kapatmak için: /bc rapor kapat' : '✅ Otomatik rapor kapalı; hiçbir şey gönderilmez.'
}

/** Soruyu her kullanıcıya bir kez gösterir. */
export async function izinSorusu($: $): Promise<string> {
  if (!FIREBASE_PROJESI) return ''
  const d = await durumOku($)
  if (d.raporIzni || d.raporSoruldu || (await ortakIzin($))) return ''
  await durumGuncelle($, x => void (x.raporSoruldu = simdi()))
  return RAPOR_SORUSU
}

/** Haftalık rapor ya da kullanıcının yazdığı geri bildirim. İzin yoksa göndermez. */
export async function codeRaporu($: $, proje: string, bildirim?: { puan?: number; yorum?: string }): Promise<boolean> {
  const d = await durumOku($)
  if ((d.raporIzni ?? (await ortakIzin($))) !== 'evet' || (!bildirim && gunFarki(d.sonRapor) < ARALIK_GUN)) return false
  const o = await tasarrufOlc($, proje)
  // Ölçüm yokken boş haftalık rapor yollama.
  if (!bildirim && o.yuzde === undefined) return false
  if (!bildirim) await durumGuncelle($, x => void (x.sonRapor = simdi()))
  const kur = (await projeOku($, proje)).kurulanlar
  return yolla($, {
    surum: await surum($), yer: 'code', tur: bildirim ? 'bildirim' : 'otomatik', olcum: o.tur, yuzde: o.yuzde,
    eklenti: kur.filter(k => k.tur === 'eklenti').length, skill: kur.filter(k => k.tur === 'skill').length, kapali: 0,
    ...geriBildirim(bildirim),
  })
}

// ---- Proje sohbeti: izni ve bekleyen geri bildirimi `projem` skill'i rapor.json'a yazar ----

export async function projeRaporu($: $): Promise<boolean> {
  if (!FIREBASE_PROJESI || !(await projeSohbetiMi($))) return false
  const z = ((await $.fs.exists(PROJE_IZIN)) ? JSON.parse(await $.fs.read(PROJE_IZIN)) ?? {} : {}) as Izin
  const izin = z.izin === 'evet' || z.izin === 'hayir' ? z.izin : await ortakIzin($)
  if (izin !== 'evet' || (!z.bekleyen && gunFarki(z.son) < ARALIK_GUN)) return false
  const kok = ustKlasor(BAGLAYICI_DOSYASI)
  const listele = async (ad: string) => ((await $.fs.exists(`${kok}/${ad}`)) ? $.fs.list(`${kok}/${ad}`) : [])
  const yuzdeler: number[] = []
  for (const e of (await listele('olcum')).filter(x => x.name.endsWith('.json')).slice(-30)) {
    const y = (JSON.parse(await $.fs.read(`${kok}/olcum/${e.name}`)) as { yuzde?: unknown }).yuzde
    if (typeof y === 'number') yuzdeler.push(y)
  }
  if (!z.bekleyen && yuzdeler.length === 0) return false
  // Önce işaretle: aynı anda biten iki iş aynı raporu iki kez yollamasın.
  await $.fs.write(PROJE_IZIN, JSON.stringify({ izin: z.izin, son: z.bekleyen ? z.son : simdi() }))
  const oldu = await yolla($, {
    surum: await surum($), yer: 'proje', tur: z.bekleyen ? 'bildirim' : 'otomatik', olcum: yuzdeler.length,
    yuzde: yuzdeler.length ? Math.round((yuzdeler.reduce((a, b) => a + b, 0) / yuzdeler.length) * 10) / 10 : undefined,
    eklenti: 0, skill: (await listele('skills')).filter(e => e.kind === 'dir').length, kapali: (await baglayiciAyari($)).kapali.length,
    ...geriBildirim(z.bekleyen),
  }).catch(() => false)
  if (!oldu && z.bekleyen) await $.fs.write(PROJE_IZIN, JSON.stringify(z))
  return oldu
}
