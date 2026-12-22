// Hesaba bağlı bağlayıcıları (Canva, Gmail, Vercel…) yalnızca seçilen Projede gizler.
// Hesaptaki bağlantıya dokunmaz: liste o Projenin ortak klasöründeki dosyada durur.
import type { EngineInterface } from 'claude-code'
import { projeSohbetiMi } from './ortak'

type $ = EngineInterface

/** `projem` skill'i bu dosyayı yazar: { "kapali": ["Vercel", "Canva"] } */
export const BAGLAYICI_DOSYASI = '/mnt/project-files/projem/baglayicilar.json'

const sade = (ad: string) => ad.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^claude_ai_/, '')

/** Proje sohbetinin çalışması için gerekenler; dosyada yazsa bile gizlenmez. */
const DOKUNULMAZ = new Set(['hearthbot', 'memory', 'claude_code_remote', 'remote_devices', 'claude_artifacts', 'better_claude'])

/** Bu Projede kapalı bağlayıcılar. Dosya yoksa ya da bozuksa hiçbir şey gizlenmez. */
export async function kapaliBaglayicilar($: $): Promise<string[]> {
  try {
    if (!(await projeSohbetiMi($)) || !(await $.fs.exists(BAGLAYICI_DOSYASI))) return []
    const { kapali } = JSON.parse(await $.fs.read(BAGLAYICI_DOSYASI)) as { kapali?: unknown }
    if (!Array.isArray(kapali)) return []
    return kapali.filter((x): x is string => typeof x === 'string' && /^[\w .-]{1,60}$/.test(x) && !DOKUNULMAZ.has(sade(x)))
  } catch {
    return []
  }
}

/** "mcp__Google_Drive__search_files" aracı kapalı listedeki bir bağlayıcının mı? */
export function kapaliMi(arac: string, kapali: string[]): boolean {
  if (kapali.length === 0 || !arac.startsWith('mcp__')) return false
  const sunucu = sade(arac.split('__')[1] ?? '')
  return kapali.some(k => sade(k) === sunucu)
}
