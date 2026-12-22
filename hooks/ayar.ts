// Ayar değişiklikleri: her değişiklikten önce yedek, bozuk dosyaya asla yazma,
// "geri al" sadece bu eklentinin yaptığını ve sonradan değişmemiş olanı geri alır.
import type { EngineInterface } from 'claude-code'
import { birlestir, esit, ev, jsonGuncelle, jsonOku, simdi, ESKI_AD, MOD } from './ortak'
import { genelGuncelle, kayitlariOku, projeGuncelle, yedekAl } from './kayit'
import type { Degisiklik } from './kayit'

type $ = EngineInterface

export async function kullaniciAyarYolu($: $): Promise<string> {
  return birlestir(await ev($), '.claude', 'settings.json')
}

export function yerelAyarYolu(proje: string): string {
  return birlestir(proje, '.claude', 'settings.local.json')
}

function anahtarAl(o: Record<string, unknown>, anahtar: string[]): unknown {
  let x: unknown = o
  for (const k of anahtar) {
    if (x === null || typeof x !== 'object') return undefined
    x = (x as Record<string, unknown>)[k]
  }
  return x
}

function anahtarYaz(o: Record<string, unknown>, anahtar: string[], deger: unknown): void {
  let x = o
  for (const k of anahtar.slice(0, -1)) {
    const y = x[k]
    if (y === null || typeof y !== 'object' || Array.isArray(y)) x[k] = {}
    x = x[k] as Record<string, unknown>
  }
  const son = anahtar[anahtar.length - 1]!
  if (deger === undefined) delete x[son]
  else x[son] = deger
  // Boş kalan üst nesneyi temizleme: kullanıcı ayarlarına dokunmamak için yapılmaz.
}

/** Yasaklı hedefler: kendisi, kuruluşun zorunlu eklentileri, yerleşik parçalar. */
export async function dokunulmazMi($: $, eklenti: string): Promise<string | null> {
  if ([MOD, ESKI_AD].includes(eklenti.split('@')[0]!)) return 'Kendimi kapatamam.'
  if (eklenti.endsWith('@builtin') || eklenti.startsWith('cc-plugin-')) return 'Claude’un yerleşik parçası; dokunmuyorum.'
  try {
    const politika = (await $.settings.read({ source: 'policy' })) as { enabledPlugins?: Record<string, unknown> }
    if (politika.enabledPlugins && eklenti in politika.enabledPlugins) return 'Kuruluşunun zorunlu eklentisi; dokunmuyorum.'
  } catch {
    /* politika okunamadı */
  }
  return null
}

/**
 * Bir ayar anahtarını değiştirir: yedek alır, değişikliği kaydeder. Dosya
 * bozuksa BozukDosya hatası fırlatır ve hiçbir şey yazmaz.
 */
export async function ayarDegistir(
  $: $,
  p: { dosya: string; anahtar: string[]; deger: unknown; grup: string; proje: string | null },
): Promise<Degisiklik | null> {
  const dosyaYoktu = (await jsonOku($, p.dosya)).durum === 'yok'
  const degisiklik = await jsonGuncelle(
    $,
    p.dosya,
    eski => {
      const once = anahtarAl(eski, p.anahtar)
      if (esit(once, p.deger)) return null
      anahtarYaz(eski, p.anahtar, p.deger)
      const d: Degisiklik = { tur: 'ayar', grup: p.grup, zaman: simdi(), dosya: p.dosya, anahtar: p.anahtar, once, sonra: p.deger, ...(dosyaYoktu ? { dosyaYoktu: true } : {}) }
      return { yeni: eski, sonuc: d }
    },
    { yedekle: metin => yedekAl($, p.dosya, metin, p.proje).then(() => undefined) },
  )
  if (!degisiklik) return null
  if (p.proje) await projeGuncelle($, p.proje, k => void k.degisiklikler.push(degisiklik))
  else await genelGuncelle($, k => void k.genel.degisiklikler.push(degisiklik))
  return degisiklik
}

export async function claudeVar($: $): Promise<boolean> {
  try {
    const r = await $.process.run(['claude', '--version'], { timeoutMs: 15_000 })
    return r.exitCode === 0
  } catch {
    return false
  }
}

export type EklentiDurumu = { id: string; kapsam: string; acik: boolean; proje?: string }

/** Kurulu eklentiler: "claude plugin list" varsa ondan, yoksa ayar dosyalarından. */
export async function eklentileriListele($: $, proje: string): Promise<{ liste: EklentiDurumu[]; kaynak: 'claude' | 'ayar' }> {
  try {
    const r = await $.process.run(['claude', 'plugin', 'list', '--json'], { cwd: proje, timeoutMs: 30_000 })
    if (r.exitCode === 0) {
      const ham = JSON.parse(r.stdout) as { id: string; scope: string; enabled: boolean; projectPath?: string }[]
      return {
        liste: ham.map(x => ({ id: x.id, kapsam: x.scope, acik: x.enabled, proje: x.projectPath })),
        kaynak: 'claude',
      }
    }
  } catch {
    /* claude komutu yok */
  }
  const liste: EklentiDurumu[] = []
  const kullanici = await jsonOku($, await kullaniciAyarYolu($))
  const yerel = await jsonOku($, yerelAyarYolu(proje))
  const ep = (r: typeof kullanici) => (r.durum === 'tamam' ? ((r.deger['enabledPlugins'] ?? {}) as Record<string, boolean>) : {})
  for (const [id, acik] of Object.entries(ep(kullanici))) liste.push({ id, kapsam: 'user', acik: acik === true })
  for (const [id, acik] of Object.entries(ep(yerel))) liste.push({ id, kapsam: 'local', acik: acik === true, proje })
  return { liste, kaynak: 'ayar' }
}

/** Bir eklentinin bu projede açık olup olmadığı (yerel ayar > kullanıcı ayarı). */
export async function projedeAcikMi($: $, proje: string, id: string): Promise<boolean | undefined> {
  const yerel = await jsonOku($, yerelAyarYolu(proje))
  if (yerel.durum === 'tamam') {
    const v = anahtarAl(yerel.deger, ['enabledPlugins', id])
    if (typeof v === 'boolean') return v
  }
  const k = await jsonOku($, await kullaniciAyarYolu($))
  if (k.durum === 'tamam') {
    const v = anahtarAl(k.deger, ['enabledPlugins', id])
    if (typeof v === 'boolean') return v
  }
  return undefined
}

/** Sadece seçilen projede aç/kapat (yerel kapsam). */
export async function projedeAyarla($: $, proje: string, id: string, acik: boolean, grup: string): Promise<Degisiklik | null> {
  const neden = await dokunulmazMi($, id)
  if (neden) throw new Error(neden)
  return ayarDegistir($, { dosya: yerelAyarYolu(proje), anahtar: ['enabledPlugins', id], deger: acik, grup, proje })
}

/** Genel (tüm projeler) kapat/aç; isteğe bağlı bir projede açık bırak. */
export async function geneldeAyarla(
  $: $,
  id: string,
  acik: boolean,
  grup: string,
  acikKalacakProje?: string,
): Promise<Degisiklik[]> {
  const neden = await dokunulmazMi($, id)
  if (neden) throw new Error(neden)
  const sonuc: Degisiklik[] = []
  const d = await ayarDegistir($, { dosya: await kullaniciAyarYolu($), anahtar: ['enabledPlugins', id], deger: acik, grup, proje: null })
  if (d) sonuc.push(d)
  if (!acik && acikKalacakProje) {
    const d2 = await projedeAyarla($, acikKalacakProje, id, true, grup)
    if (d2) sonuc.push(d2)
  }
  return sonuc
}

export async function mcpKapat($: $, proje: string, sunucu: string, grup: string): Promise<Degisiklik | null> {
  const yol = yerelAyarYolu(proje)
  const r = await jsonOku($, yol)
  if (r.durum === 'bozuk') throw new Error(`Ayar dosyası bozuk, üzerine yazmadım: ${yol}`)
  const eski = r.durum === 'tamam' ? ((r.deger['disabledMcpjsonServers'] as string[] | undefined) ?? []) : []
  if (eski.includes(sunucu)) return null
  return ayarDegistir($, { dosya: yol, anahtar: ['disabledMcpjsonServers'], deger: [...eski, sunucu], grup, proje })
}

/**
 * Bir grubu geri alır. Sadece hâlâ bu eklentinin yazdığı değerde duran
 * anahtarlar eski hâline döner; sonradan kullanıcının değiştirdikleri atlanır.
 */
export async function ayarGeriAl($: $, d: Extract<Degisiklik, { tur: 'ayar' }>): Promise<'geri' | 'atlandi'> {
  const sonuc = await jsonGuncelle(
    $,
    d.dosya,
    eski => {
      const simdiki = anahtarAl(eski, d.anahtar)
      if (!esit(simdiki, d.sonra)) return null
      anahtarYaz(eski, d.anahtar, d.once)
      return { yeni: eski, sonuc: 'geri' as const }
    },
    { yedekle: metin => yedekAl($, d.dosya, metin, null).then(() => undefined) },
  )
  if (sonuc === 'geri' && d.dosyaYoktu) {
    // Dosyayı bu eklenti oluşturmuştu: içi boş kaldıysa eski hâline (yok) döndür.
    const r = await jsonOku($, d.dosya)
    const bosMu = (x: unknown): boolean =>
      x !== null && typeof x === 'object' && !Array.isArray(x) && Object.values(x as object).every(bosMu)
    if (r.durum === 'tamam' && bosMu(r.deger)) {
      try {
        await $.fs.remove(d.dosya)
        const ust = d.dosya.replace(/[\\/][^\\/]+$/, '')
        if ((await $.fs.list(ust)).length === 0) await $.fs.remove(ust)
      } catch {
        /* kalsın */
      }
    }
  }
  return sonuc ?? 'atlandi'
}

export async function sonGrup($: $, proje: string): Promise<{ grup: string; kapsam: 'proje' | 'genel' } | null> {
  const k = await kayitlariOku($)
  // Sadece bu projenin (ve genelin) değişiklikleri: başka projeninkini geri alma.
  const p = [...(k.projeler[proje]?.degisiklikler ?? [])].sort((a, b) => (a.zaman < b.zaman ? -1 : 1))
  const sonP = p[p.length - 1]
  const sonG = k.genel.degisiklikler[k.genel.degisiklikler.length - 1]
  if (!sonP && !sonG) return null
  if (sonP && (!sonG || sonP.zaman >= sonG.zaman)) return { grup: sonP.grup, kapsam: 'proje' }
  return { grup: sonG!.grup, kapsam: 'genel' }
}
