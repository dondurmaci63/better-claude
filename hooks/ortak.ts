// Ortak yardımcılar: yollar, güvenli JSON okuma/yazma, yedek, özet (hash).
import type { EngineInterface } from 'claude-code'

type $ = EngineInterface

/** Eklentinin adı; plugin.json'daki "name" ile aynı olmak zorunda (durum ve araç adları buna bağlı). */
export const MOD = 'better-claude'
/** Kayıt klasörü ve eski ad: 1.0.0 kayıtları kaybolmasın diye değişmedi. */
export const ESKI_AD = 'token-yardimcisi'

export function birlestir(...parcalar: string[]): string {
  const ilk = parcalar[0] ?? ''
  const geri = parcalar
    .slice(1)
    .map(p => p.replace(/^[\\/]+|[\\/]+$/g, ''))
    .filter(p => p !== '')
  const bas = ilk.replace(/[\\/]+$/g, '')
  return [bas, ...geri].join('/')
}

export function ustKlasor(yol: string): string {
  const t = yol.replace(/[\\/]+$/g, '')
  const i = Math.max(t.lastIndexOf('/'), t.lastIndexOf('\\'))
  return i <= 0 ? t.slice(0, Math.max(i, 1)) : t.slice(0, i)
}

export function ad(yol: string): string {
  const t = yol.replace(/[\\/]+$/g, '')
  const i = Math.max(t.lastIndexOf('/'), t.lastIndexOf('\\'))
  return t.slice(i + 1)
}

/** Kullanıcı klasörü. Testte TOKEN_YARDIMCISI_EV ile deneme klasörüne yönlenir. */
export async function ev($: $): Promise<string> {
  const deneme = await $.env.get('TOKEN_YARDIMCISI_EV')
  if (deneme) return deneme
  const home = await $.env.get('HOME')
  if (home) return home
  const win = await $.env.get('USERPROFILE')
  return win ?? '.'
}

/** claude.ai Proje sohbeti mi? Orada tuş, bildirim ve eklenti komutları kullanıcıya ulaşmaz; işi `projem` skill'i yapar. */
export async function projeSohbetiMi($: $): Promise<boolean> {
  if ((await $.env.get('CLAUDE_CODE_PROJECTS_SESSION')) === '1') return true
  return (await $.env.get('CLAUDE_CODE_ENTRYPOINT')) === 'remote_projects'
}

/** Bulut oturumu mu? Orada commit edilmeyen dosyalar oturumla birlikte silinir. */
export async function bulutMu($: $): Promise<boolean> {
  return (await $.env.get('CLAUDE_CODE_REMOTE')) === 'true'
}

export async function veriKlasoru($: $): Promise<string> {
  return birlestir(await ev($), '.claude', ESKI_AD)
}

export function bugun(): string {
  return new Date().toISOString().slice(0, 10)
}

export function simdi(): string {
  return new Date().toISOString()
}

export function gunFarki(isoTarih: string | undefined): number {
  if (!isoTarih) return Infinity
  const t = Date.parse(isoTarih)
  if (Number.isNaN(t)) return Infinity
  return (Date.now() - t) / 86_400_000
}

export async function sha256(metin: string): Promise<string> {
  const veri = new TextEncoder().encode(metin)
  const ozet = await crypto.subtle.digest('SHA-256', veri)
  return [...new Uint8Array(ozet)].map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function varMi($: $, yol: string): Promise<boolean> {
  try {
    return await $.fs.exists(yol)
  } catch {
    return false
  }
}

export type JsonOku =
  | { durum: 'yok' }
  | { durum: 'tamam'; deger: Record<string, unknown>; surum: number | undefined; metin: string }
  | { durum: 'bozuk'; hata: string }

/** Bir JSON dosyasını okur; bozuksa asla "boş" saymaz, "bozuk" der. */
export async function jsonOku($: $, yol: string): Promise<JsonOku> {
  if (!(await varMi($, yol))) return { durum: 'yok' }
  let surum: number | undefined
  let metin: string
  try {
    surum = (await $.fs.stat(yol)).version
    metin = await $.fs.read(yol)
  } catch (h) {
    return { durum: 'bozuk', hata: `okunamadı: ${String(h).slice(0, 120)}` }
  }
  if (metin.trim() === '') return { durum: 'tamam', deger: {}, surum, metin }
  try {
    const deger: unknown = JSON.parse(metin)
    if (deger === null || typeof deger !== 'object' || Array.isArray(deger)) {
      return { durum: 'bozuk', hata: 'nesne değil' }
    }
    return { durum: 'tamam', deger: deger as Record<string, unknown>, surum, metin }
  } catch (h) {
    return { durum: 'bozuk', hata: String(h).slice(0, 120) }
  }
}

export class BozukDosya extends Error {
  constructor(public yol: string, public neden: string) {
    super(`Ayar dosyası bozuk, üzerine yazmadım: ${yol} (${neden})`)
  }
}

/**
 * Bir JSON dosyasını "oku-değiştir-yaz" ile günceller. Aynı anda açık iki
 * sohbet birbirinin yazdığını ezmesin diye sürüm koşullu yazar ve çakışmada
 * yeniden dener. Dosya bozuksa hiç yazmaz.
 */
export async function jsonGuncelle<T>(
  $: $,
  yol: string,
  degistir: (eski: Record<string, unknown>) => { yeni: Record<string, unknown>; sonuc: T } | null,
  secenek: { yedekle?: (metin: string) => Promise<void> } = {},
): Promise<T | null> {
  for (let deneme = 0; deneme < 8; deneme++) {
    const okunan = await jsonOku($, yol)
    if (okunan.durum === 'bozuk') throw new BozukDosya(yol, okunan.hata)
    const eski = okunan.durum === 'tamam' ? okunan.deger : {}
    const cikti = degistir(structuredClone(eski))
    if (cikti === null) return null
    if (okunan.durum === 'tamam' && secenek.yedekle) await secenek.yedekle(okunan.metin)
    const metin = JSON.stringify(cikti.yeni, null, 2) + '\n'
    const kosul = okunan.durum === 'tamam' ? okunan.surum : 0
    if (kosul === undefined) {
      await $.fs.write(yol, metin)
      return cikti.sonuc
    }
    const r = await $.fs.write(yol, metin, { ifVersion: kosul })
    if (r.isSet) return cikti.sonuc
    await $.clock.sleep(40 + deneme * 60)
  }
  throw new Error(`${yol} başka bir sohbet tarafından sürekli değiştiriliyor; daha sonra tekrar dene.`)
}

export function esit(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function kisalt(metin: string, uzunluk: number): string {
  const t = metin.replace(/\s+/g, ' ').trim()
  return t.length <= uzunluk ? t : t.slice(0, uzunluk - 1) + '…'
}

/** Kabaca token tahmini (İngilizce ~4, Türkçe ~3 karakter/token). */
export function tokenTahmini(metin: string): number {
  const turkce = /[çğıöşüÇĞİÖŞÜ]/.test(metin)
  return Math.ceil(metin.length / (turkce ? 3 : 4))
}

export function hataMetni(h: unknown): string {
  if (h instanceof Error) return h.message
  return String(h)
}
