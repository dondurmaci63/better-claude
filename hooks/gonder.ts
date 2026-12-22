// Gönüllü otomatik rapor. Kullanıcı açıkça "evet" demeden hiçbir şey gönderilmez;
// sonra günde bir, yalnızca aşağıdaki alanlar gider (README > Geri bildirim).
import type { EngineInterface } from 'claude-code'
import { BAGLAYICI_DOSYASI, baglayiciAyari } from './baglayici'
import { bugun, projeSohbetiMi, simdi, ustKlasor } from './ortak'
import { durumGuncelle, durumOku, kayitlariOku, projeOku } from './kayit'
import { tasarrufOlc } from './islemler'
import { sayimMetni, topla } from './sayim'
import type { Sayim } from './sayim'

type $ = EngineInterface

/** Raporların toplandığı Firebase projesi. Gizli değildir; koruma firebase/firestore.rules içindedir. */
export const FIREBASE_PROJESI = 'better-claude-rapor'

/** Kullanıcının yazdığı geri bildirim (`raporlar`). */
export type Rapor = {
  surum: string
  yer: 'code' | 'proje'
  tur: 'bildirim'
  olcum: number
  eklenti: number
  skill: number
  kapali: number
  yuzde?: number
  puan?: number
  yorum?: string
}

/** Günlük rapor (`gunluk`). Belge adı gün_kimlik_proje olduğu için aynı gün ikinci kez eklenemez. */
export type Gunluk = {
  gun: string
  grup: string
  proje: string
  surum: string
  claude: string
  yer: 'code' | 'proje'
  projeSayisi: number
  olcum: number
  eklenti: number
  skill: number
  kapali: number
  komutlar: string
  hatalar: string
  yuzde?: number
  baglam?: number
  gizliArac?: number
  projeler?: string
}

export const RAPOR_SORUSU =
  '📮 Geliştirmeye yardım etmek ister misin? "Evet" dersen günde bir kez, Claude\'u ilk açtığında ayrıntılı rapor kendiliğinden gider:\n' +
  '• eklenti ve Claude sürümü, tahmini tasarruf yüzdesi, ölçüm sayısı, ortalama token\n' +
  '• kurulan eklenti/skill ve kapatılan bağlayıcı sayısı; projeler adları yerine "Proje 1, Proje 2" diye ayrı ayrı\n' +
  '• hangi /bc komutunun kaç kez kullanıldığı ve hata türleri\n' +
  '• raporlarını yan yana getiren rastgele bir kimlik\n' +
  'Geri bildirim yazarsan puanın ve yorumun da gider. Komuttan sonra yazdıkların, sohbet, dosya, proje, eklenti ve hesap adı gitmez.\n' +
  'Açmak için: /bc aç rapor · İstediğin an kapatmak için: /bc kapat rapor'

type Izin = { izin?: string; grup?: string; proje?: string; gunluk?: string; kapsam?: string; bekleyen?: { puan?: number; yorum?: string } }

const DETAYLI = /^detayli-([0-9a-f]{12})$/
const rastgele = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('')
const kimlikMi = (x: unknown, n: number): x is string => typeof x === 'string' && new RegExp(`^[0-9a-f]{${n}}$`).test(x)

/**
 * Bulut ortamındaki değişken: aynı ortamı kullanan bütün Projelerde geçerli tek izin.
 * "detayli-<kimlik>": günlük rapor. "evet": 1.6'nın eski izni, yalnızca geri bildirim için geçerli. "hayir": kapalı.
 * Kullanıcı onay kartıyla ekler; Projenin ya da bilgisayarın kendi ayarı varsa o önce gelir.
 */
async function ortakIzin($: $): Promise<string> {
  return (await $.env.get('BETTER_CLAUDE_RAPOR')) ?? ''
}

const PROJE_IZIN = `${ustKlasor(BAGLAYICI_DOSYASI)}/rapor.json`

/** Firestore'un beklediği biçim. */
export function belge(r: Rapor | Gunluk): string {
  const alan = (v: string | number) => (typeof v === 'string' ? { stringValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  return JSON.stringify({ fields: Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined).map(([k, v]) => [k, alan(v as string | number)])) })
}

async function yolla($: $, yol: string, r: Rapor | Gunluk): Promise<boolean> {
  if (!FIREBASE_PROJESI) return false
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJESI}/databases/(default)/documents/${yol}`
  const y = await $.http.fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: belge(r), timeoutMs: 8000 })
  return y.ok || y.status === 409 // 409: bugünkü rapor zaten var
}

function gunlukYolla($: $, r: Gunluk): Promise<boolean> {
  return yolla($, `gunluk?documentId=${r.gun}_${r.grup}_${r.proje}`, r)
}

const ort = (l: number[]): number | undefined => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : undefined)
const yuvarla = (n: number | undefined, ondalik = 1): number | undefined => (n === undefined ? undefined : Math.round(n * ondalik) / ondalik)

async function surum($: $): Promise<string> {
  return (JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`)) as { version: string }).version
}

function geriBildirim(b: { puan?: unknown; yorum?: unknown } | undefined): Pick<Rapor, 'puan' | 'yorum'> {
  const puan = Number.isInteger(b?.puan) && Number(b!.puan) >= 1 && Number(b!.puan) <= 5 ? Number(b!.puan) : undefined
  const yorum = typeof b?.yorum === 'string' && b.yorum.trim() ? b.yorum.trim().slice(0, 500) : undefined
  return { puan, yorum }
}

async function claudeSurumu($: $): Promise<string> {
  return /^[0-9.]{1,20}/.exec((await $.session.version()).version)?.[0] ?? '0'
}

// ---- Code sekmesi --------------------------------------------------------

export async function izinAyarla($: $, acik: boolean): Promise<string> {
  await durumGuncelle($, d => {
    d.raporIzni = acik ? 'detayli' : 'hayir'
    d.gunlukSoruldu ??= simdi()
  })
  return acik ? '✅ Günlük rapor açık. Teşekkürler! Kapatmak için: /bc kapat rapor' : '✅ Otomatik rapor kapalı; hiçbir şey gönderilmez.'
}

/** Soruyu her kullanıcıya bir kez gösterir. 1.6'da "evet" diyene de sorulur: yeni rapor daha sık ve ayrıntılı. */
export async function izinSorusu($: $): Promise<string> {
  if (!FIREBASE_PROJESI) return ''
  const d = await durumOku($)
  const ortak = await ortakIzin($)
  if (d.gunlukSoruldu || d.raporIzni === 'detayli' || d.raporIzni === 'hayir' || ortak === 'hayir' || DETAYLI.test(ortak)) return ''
  await durumGuncelle($, x => void (x.gunlukSoruldu = simdi()))
  return RAPOR_SORUSU
}

/** Komut ve hata sayıları bu bilgisayarda birikir, izin varsa günlük raporla gider. */
export async function codeSay($: $, komut?: string, hata?: string): Promise<void> {
  await durumGuncelle($, d => {
    d.komut = topla([d.komut, komut ? { [komut]: 1 } : {}])
    d.hata = topla([d.hata, hata ? { [hata]: 1 } : {}])
  })
}

/** Günün ilk açılışında genel özet ve proje dökümü. İzin yoksa göndermez. */
export async function codeRaporu($: $): Promise<boolean> {
  const d = await durumOku($)
  const ortak = await ortakIzin($)
  const gun = bugun()
  if (d.sonGunluk === gun || !(d.raporIzni === 'detayli' || (d.raporIzni !== 'hayir' && DETAYLI.test(ortak)))) return false
  const kimlik = kimlikMi(d.raporKimligi, 12) ? d.raporKimligi : (DETAYLI.exec(ortak)?.[1] ?? rastgele(12))
  await durumGuncelle($, x => {
    x.sonGunluk = gun
    x.raporKimligi = kimlik
  })
  const satir: string[] = []
  const yuzdeler: number[] = []
  let olcum = 0
  let token = 0
  let eklenti = 0
  let skill = 0
  const projeler = Object.entries((await kayitlariOku($)).projeler)
  for (const [yol, p] of projeler) {
    const o = await tasarrufOlc($, yol)
    const e = p.kurulanlar.filter(k => k.tur === 'eklenti').length
    const s = p.kurulanlar.filter(k => k.tur === 'skill').length
    olcum += o.tur
    token += o.tur * (o.genelOrtalama ?? 0)
    eklenti += e
    skill += s
    if (o.yuzde !== undefined) yuzdeler.push(o.yuzde)
    if (satir.length < 20) satir.push(`Proje ${satir.length + 1}: ${o.yuzde === undefined ? 'oran yok' : `%${o.yuzde} tasarruf`}, ${o.tur} mesaj, ${o.genelOrtalama ?? 0} token/mesaj, ${e} eklenti, ${s} skill`)
  }
  const oldu = await gunlukYolla($, {
    gun, grup: kimlik, proje: 'code', surum: await surum($), claude: await claudeSurumu($), yer: 'code',
    projeSayisi: projeler.length, olcum, eklenti, skill, kapali: 0,
    komutlar: sayimMetni(d.komut ?? {}), hatalar: sayimMetni(d.hata ?? {}),
    yuzde: yuvarla(ort(yuzdeler), 10), baglam: olcum ? Math.round(token / olcum) : undefined, projeler: satir.join('; ') || undefined,
  })
  // Gittiyse saymaya baştan başla; gitmediyse sayılar yarınki rapora kalır.
  if (oldu) {
    await durumGuncelle($, x => {
      x.komut = {}
      x.hata = {}
    })
  }
  return oldu
}

/** Kullanıcının yazdığı puan ve yorum. */
export async function codeBildirimi($: $, proje: string, bildirim: { puan?: number; yorum?: string }): Promise<boolean> {
  const izin = (await durumOku($)).raporIzni ?? (await ortakIzin($))
  if (izin !== 'evet' && izin !== 'detayli' && !DETAYLI.test(izin)) return false
  const o = await tasarrufOlc($, proje)
  const kur = (await projeOku($, proje)).kurulanlar
  return yolla($, 'raporlar', {
    surum: await surum($), yer: 'code', tur: 'bildirim', olcum: o.tur, yuzde: o.yuzde,
    eklenti: kur.filter(k => k.tur === 'eklenti').length, skill: kur.filter(k => k.tur === 'skill').length, kapali: 0,
    ...geriBildirim(bildirim),
  })
}

// ---- Proje sohbeti: izni ve bekleyen geri bildirimi `projem` skill'i rapor.json'a yazar ----

type OlcumDosyasi = { gun: string; yuzde?: unknown; baglam?: unknown; gizliArac?: unknown; komut?: Sayim; hata?: Sayim }

async function olcumleriOku($: $, kok: string): Promise<OlcumDosyasi[]> {
  if (!(await $.fs.exists(`${kok}/olcum`))) return []
  const sonuc: OlcumDosyasi[] = []
  const dosyalar = (await $.fs.list(`${kok}/olcum`)).map(e => e.name).filter(a => /^\d{4}-\d{2}-\d{2}-.*\.json$/.test(a)).sort()
  for (const ad of dosyalar.slice(-100)) {
    try {
      sonuc.push({ ...(JSON.parse(await $.fs.read(`${kok}/olcum/${ad}`)) as object), gun: ad.slice(0, 10) })
    } catch {
      /* yarım yazılmış dosya */
    }
  }
  return sonuc
}

/** Günün ilk işi bitince bu Projenin raporu, varsa bekleyen geri bildirim. Diğer Projeler buradan okunamaz. */
export async function projeRaporu($: $): Promise<boolean> {
  if (!FIREBASE_PROJESI || !(await projeSohbetiMi($))) return false
  const z = ((await $.fs.exists(PROJE_IZIN)) ? JSON.parse(await $.fs.read(PROJE_IZIN)) ?? {} : {}) as Izin
  const ortak = await ortakIzin($)
  if (z.izin === 'hayir') return false
  const ortakKimlik = DETAYLI.exec(ortak)?.[1]
  const detayli = z.izin === 'detayli' || ortakKimlik !== undefined
  const gun = bugun()
  const gunlukVar = detayli && z.gunluk !== gun
  const bildirimVar = z.bekleyen !== undefined && (detayli || z.izin === 'evet' || ortak === 'evet')
  if (!gunlukVar && !bildirimVar) return false

  const kok = ustKlasor(BAGLAYICI_DOSYASI)
  const yeni: Izin = { ...z, bekleyen: bildirimVar ? undefined : z.bekleyen }
  if (gunlukVar) {
    yeni.gunluk = gun
    yeni.grup = ortakKimlik ?? (kimlikMi(z.grup, 12) ? z.grup : rastgele(12))
    yeni.proje = kimlikMi(z.proje, 6) ? z.proje : rastgele(6)
  }
  // Önce işaretle: aynı anda biten iki iş aynı raporu iki kez yollamasın.
  await $.fs.write(PROJE_IZIN, JSON.stringify(yeni))

  const olcumler = await olcumleriOku($, kok)
  const sayilar = (ad: 'yuzde' | 'baglam' | 'gizliArac') => olcumler.slice(-30).map(o => o[ad]).filter((n): n is number => typeof n === 'number' && n >= 0)
  const yuzde = yuvarla(ort(sayilar('yuzde')), 10)
  const skill = (await $.fs.exists(`${kok}/skills`)) ? (await $.fs.list(`${kok}/skills`)).filter(e => e.kind === 'dir').length : 0
  const ortakAlan = { surum: await surum($), yer: 'proje' as const, eklenti: 0, skill, kapali: (await baglayiciAyari($)).kapali.length, yuzde }
  let oldu = true
  if (bildirimVar) {
    oldu = await yolla($, 'raporlar', { ...ortakAlan, tur: 'bildirim', olcum: sayilar('yuzde').length, ...geriBildirim(z.bekleyen) }).catch(() => false)
    if (!oldu) yeni.bekleyen = z.bekleyen
  }
  if (gunlukVar) {
    // Bugünün sayıları henüz bitmedi; son gönderilen günden düne kadar olanlar gider.
    const donem = olcumler.filter(o => o.gun < gun && o.gun >= (z.kapsam ?? ''))
    const gitti = await gunlukYolla($, {
      ...ortakAlan, gun, grup: yeni.grup!, proje: yeni.proje!, claude: await claudeSurumu($), projeSayisi: 1, olcum: sayilar('baglam').length,
      komutlar: sayimMetni(topla(donem.map(o => o.komut))), hatalar: sayimMetni(topla(donem.map(o => o.hata))),
      baglam: yuvarla(ort(sayilar('baglam'))), gizliArac: yuvarla(ort(sayilar('gizliArac'))),
    }).catch(() => false)
    if (gitti) yeni.kapsam = gun
    oldu = oldu && gitti
  }
  await $.fs.write(PROJE_IZIN, JSON.stringify(yeni))
  return oldu
}
