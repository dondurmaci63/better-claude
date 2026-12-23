// Proje sohbetinde arka planda hazırlananlar: erken özetleme ve kod haritası. Yapay zekâ kullanılmaz.
import type { EngineInterface } from 'claude-code'
import { BAGLAYICI_DOSYASI } from './baglayici'
import { ad, birlestir, ustKlasor } from './ortak'

type $ = EngineInterface

/** Sohbet bu boya gelince Claude Code eskiyi özete çevirir. Proje sohbeti boşken yaklaşık 65-80 bin token. */
export const OZET_ESIGI = 140_000

/**
 * Claude Code eşiği (pencere - 20.000) × yüzde olarak hesaplar; yüzde yoksa sona 13.000 pay bırakır.
 * Uygulamanın verdiği pencere yalnızca küçültülür. Kullanıcı kendi değerini yazdıysa null.
 */
export function ozetPenceresi(simdiki: string | undefined, uygulamanin: string | undefined, yuzde: string | undefined): number | null {
  if (simdiki && simdiki !== uygulamanin) return null
  const y = Number(yuzde)
  const pencere = Math.round(y > 0 && y <= 100 ? OZET_ESIGI / (y / 100) + 20_000 : OZET_ESIGI + 33_000)
  return simdiki && Number(simdiki) <= pencere ? null : pencere
}

export async function erkenOzet($: $): Promise<void> {
  const p = ozetPenceresi(await $.env.get('CLAUDE_CODE_AUTO_COMPACT_WINDOW'), await $.env.get('CLAUDE_CODE_HOST_AUTO_COMPACT_WINDOW'), await $.env.get('CLAUDE_AUTOCOMPACT_PCT_OVERRIDE'))
  if (p) await $.env.set('CLAUDE_CODE_AUTO_COMPACT_WINDOW', String(p))
}

/** Özette kaybolursa işi yeniden yaptıracak şeyler. */
export const OZET_TALIMATI =
  'Keep word for word: every user request that is not finished yet, user decisions and approvals, message/thread/PR ids, branch names, file paths with line numbers, commands that worked, and measured numbers. ' +
  'Keep in one line each: what was already told to the user, what was tried and failed, and the next step. ' +
  'Name note files (such as ekip/*.md) instead of repeating them. Drop file contents, long tool output and finished side topics.'

/** `/bc` bu Projeye kalıcı ekip kurmuş mu? */
export async function ekipKuruluMu($: $): Promise<boolean> {
  return $.fs.exists(`${ustKlasor(BAGLAYICI_DOSYASI)}/ekip.md`).catch(() => false)
}

const EN_AZ_DOSYA = 40
const KOD = /\.(ts|tsx|js|jsx|mjs|cjs|vue|svelte|py|go|rs|rb|php|java|kt|cs|swift|dart|scala|c|h|cc|cpp|hpp)$/i

/** Bulut kutusuna kopyalanmış, yeterince büyük depoların haritasını Projenin klasörüne yazar. */
export async function haritalariHazirla($: $, cwd: string): Promise<number> {
  const adaylar = [cwd, ...(await $.fs.list(cwd)).filter(e => e.kind === 'dir' && !e.name.startsWith('.')).slice(0, 12).map(e => birlestir(cwd, e.name))]
  let yazilan = 0
  for (const kok of adaylar) {
    if (!(await $.fs.exists(`${kok}/.git`))) continue
    const git = (args: string[]) => $.process.run(['git', '-C', kok, ...args], { timeoutMs: 20_000 })
    const liste = await git(['ls-files'])
    if (liste.exitCode !== 0 || liste.stdout.split('\n').filter(y => KOD.test(y)).length < EN_AZ_DOSYA) continue
    const hedef = `${ustKlasor(BAGLAYICI_DOSYASI)}/harita-${ad(kok).replace(/[^\w.-]/g, '-')}.md`
    const commit = (await git(['rev-parse', '--short', 'HEAD'])).stdout.trim()
    if (commit && (await $.fs.exists(hedef)) && (await $.fs.read(hedef)).slice(0, 400).includes(`commit ${commit}`)) continue
    const s = await $.process.run(['python3', `${$.plugin.root}/skills/projem/harita.py`, kok, hedef], { timeoutMs: 60_000 })
    if (s.exitCode === 0) yazilan++
  }
  return yazilan
}
