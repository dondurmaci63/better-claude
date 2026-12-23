// Tasarruf ölçümü ve gönüllü rapor. Hiçbir şeyi kendisi göndermez:
// kullanıcıya metni ve doldurulmuş bir GitHub bağlantısı gösterir, göndermeyi o yapar.
import type { EngineInterface } from 'claude-code'
import { BAGLAYICI_DOSYASI } from './baglayici'
import { bugun, ustKlasor } from './ortak'
import { projeOku } from './kayit'
import { tasarrufMetni } from './islemler'
import { codeBildirimi } from './gonder'
import type { Sayim } from './sayim'

type $ = EngineInterface

const BILDIRIM_URL = 'https://github.com/dondurmaci63/better-claude/issues/new'
const OLCUM_GUNU = 60

/** Proje thread'i başına bir küçük dosya: yalnızca sayılar, ad ya da içerik yok. */
export type Olcum = { baglam?: number; gizliArac?: number; gizliToken?: number; hafifToken?: number; yuzde?: number; dokum?: Record<string, number>; ozet?: number; ozetToken?: number; komut?: Sayim; hata?: Sayim }

/**
 * Gizlenen araç adları ile hafif çalışmanın çıkardığı karakterler; 4 karakter ≈ 1 token sayılır (tahmini).
 */
export function olcumHesapla(gizli: Iterable<string>, baglam: number, hafifKarakter = 0): Olcum | null {
  const adlar = [...gizli]
  if ((adlar.length === 0 && hafifKarakter <= 0) || !(baglam > 0)) return null
  const hafifToken = Math.round(hafifKarakter / 4)
  const gizliToken = Math.round(adlar.reduce((n, a) => n + a.length + 1, 0) / 4)
  const az = gizliToken + hafifToken
  return { gizliArac: adlar.length, gizliToken, ...(hafifToken ? { hafifToken } : {}), baglam, yuzde: Math.round((az / (baglam + az)) * 1000) / 10 }
}

/** Bu thread'in ölçümünü Projenin klasörüne yazar (her turda aynı dosya), eskileri siler. */
export async function olcumYaz($: $, kimlik: string, o: Olcum, ilk: boolean): Promise<void> {
  const klasor = `${ustKlasor(BAGLAYICI_DOSYASI)}/olcum`
  await $.fs.write(`${klasor}/${kimlik}.json`, JSON.stringify(o))
  if (!ilk) return
  const sinir = new Date(Date.now() - OLCUM_GUNU * 86_400_000).toISOString().slice(0, 10)
  for (const e of await $.fs.list(klasor)) {
    if (e.kind === 'file' && /^\d{4}-\d{2}-\d{2}-[a-z0-9]+\.json$/.test(e.name) && e.name.slice(0, 10) < sinir) await $.fs.remove(`${klasor}/${e.name}`)
  }
}

export function olcumKimligi(): string {
  return `${bugun()}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

/** "/bc yorum [1-5] [yorum]": raporu gösterir. Proje adı, yol, eklenti adı ve hesap bilgisi eklenmez. */
export async function bildirimMetni($: $, proje: string, girdi: string): Promise<string> {
  const x = /^([1-5])(?:\s*\/\s*5)?(?=\s|$)\s*([\s\S]*)$/.exec(girdi.trim())
  const puan = x ? `${x[1]}/5` : ''
  const yorum = (x ? x[2]! : girdi).trim().slice(0, 1000)
  if ((puan || yorum) && (await codeBildirimi($, proje, { puan: x ? Number(x[1]) : undefined, yorum }).catch(() => false))) {
    return `✅ Geri bildirimin gönderildi, teşekkürler!${puan ? ` Puan: ${puan}` : ''}${yorum ? `\nYorum: ${yorum.slice(0, 500)}` : ''}`
  }
  const { version } = JSON.parse(await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`)) as { version: string }
  const p = await projeOku($, proje)
  const say = (tur: string) => p.kurulanlar.filter(k => k.tur === tur).length
  const rapor = [
    `Better-Claude: ${version}`,
    `Claude Code: ${(await $.session.version()).version}`,
    'Yer: Code sekmesi / terminal',
    await tasarrufMetni($, proje),
    `Bu projeye kurulan: ${say('eklenti')} eklenti, ${say('skill')} skill`,
    `Puan: ${puan || '(1-5 arası yaz)'}`,
    `Yorum: ${yorum || '(ne işe yaradı, ne takıldı?)'}`,
  ].join('\n')
  const url = `${BILDIRIM_URL}?title=${encodeURIComponent(`Geri bildirim ${version}${puan ? ` (${puan})` : ''}`)}&body=${encodeURIComponent(rapor)}`
  return [
    'Raporun hazır, hiçbir yere gönderilmedi:',
    rapor,
    `Göndermek istersen bağlantıyı aç, okuyup düzelt ve "Create" tuşuna bas:\n${url}`,
    '⚠️ GitHub hesabınla herkese açık yayınlanır. Proje adı, şifre ya da kişisel bilgi yazma.',
  ].join('\n\n')
}
