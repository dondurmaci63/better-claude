// Hesaba bağlı bağlayıcıları (Canva, Gmail, Vercel…) yalnızca seçilen Projede gizler.
// Hesaptaki bağlantıya dokunmaz: liste o Projenin ortak klasöründeki dosyada durur.
import type { EngineInterface } from 'claude-code'
import { projeSohbetiMi } from './ortak'

type $ = EngineInterface

/**
 * `projem` skill'i bu dosyayı yazar: { "kapali": ["Vercel", "Google Drive"], "acik": ["Google Drive 1a2b3c4d"] }
 * "kapali" bir bağlayıcının bütün hesaplarını kapatır; "acik" içinden bir hesabı açık bırakır.
 */
export const BAGLAYICI_DOSYASI = '/mnt/project-files/projem/baglayicilar.json'

export type BaglayiciAyari = { kapali: string[]; acik: string[]; bozuk?: true; hafif?: false }

const sade = (ad: string) => ad.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^claude_ai_/, '')
/** Aynı bağlayıcı ikinci hesapla eklenince adının sonuna 8 haneli bir kod gelir; kodsuz adı verir. */
const kodsuz = (sadeAd: string) => sadeAd.replace(/_[0-9a-f]{8}$/, '')

/** Proje sohbetinin çalışması için gerekenler; dosyada yazsa bile gizlenmez. */
const DOKUNULMAZ = new Set(['hearthbot', 'memory', 'claude_code_remote', 'remote_devices', 'claude_artifacts', 'better_claude'])

function adlar(x: unknown): string[] {
  return Array.isArray(x) ? x.filter((a): a is string => typeof a === 'string' && /^[\w .-]{1,60}$/.test(a) && !DOKUNULMAZ.has(kodsuz(sade(a)))) : []
}

/** Bu Projenin bağlayıcı ayarı. Dosya yoksa ya da bozuksa hiçbir şey gizlenmez. */
export async function baglayiciAyari($: $): Promise<BaglayiciAyari> {
  try {
    if ((await projeSohbetiMi($)) && (await $.fs.exists(BAGLAYICI_DOSYASI))) {
      const d = JSON.parse(await $.fs.read(BAGLAYICI_DOSYASI)) as { kapali?: unknown; acik?: unknown; hafif?: unknown }
      return { kapali: adlar(d.kapali), acik: adlar(d.acik), ...(d.hafif === false ? { hafif: false as const } : {}) }
    }
  } catch {
    return { kapali: [], acik: [], bozuk: true } // okunamadı: hiçbir şey gizleme
  }
  return { kapali: [], acik: [] }
}

function sunucuKapali(ad: string, { kapali, acik }: BaglayiciAyari): boolean {
  const sunucu = sade(ad)
  if (acik.some(a => sade(a) === sunucu)) return false
  return kapali.some(k => sade(k) === sunucu || sade(k) === kodsuz(sunucu))
}

/**
 * Kapalı bağlayıcıların sohbete eklenen tanıtım yazısını çıkarır. Yalnızca
 * "MCP Server Instructions" başlıklı listede, "## <bağlayıcı adı>" bölümlerine dokunur.
 */
export function tanitimSil(metin: string, ayar: BaglayiciAyari): string {
  const bas = metin.indexOf('# MCP Server Instructions')
  if (bas < 0 || ayar.kapali.length === 0) return metin
  const parcalar = metin.slice(bas).split(/^(?=## )/m)
  return metin.slice(0, bas) + parcalar.filter(p => !(p.startsWith('## ') && sunucuKapali(p.slice(3).split('\n')[0]!.trim(), ayar))).join('')
}

/** "mcp__Google_Drive__search_files" aracı kapalı bir bağlayıcının mı? */
export function kapaliMi(arac: string, ayar: BaglayiciAyari): boolean {
  if (ayar.kapali.length === 0 || !arac.startsWith('mcp__')) return false
  return sunucuKapali(arac.split('__')[1] ?? '', ayar)
}
