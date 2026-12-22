// GitHub'dan skill bulma, inceleme, kurma ve temiz kaldırma. Node.js/npx gerekmez:
// dosyalar doğrudan raw.githubusercontent.com'dan indirilir.
import type { EngineInterface } from 'claude-code'
import { birlestir, sha256, varMi, ustKlasor, kisalt } from './ortak'
import { frontmatter, incele, ikiliMi } from './inceleme'
import type { KuruluDosya, Oneri } from './kayit'

type $ = EngineInterface

export type DepoAdresi = { sahip: string; depo: string; ref?: string; yol?: string }

export function adresCoz(url: string): DepoAdresi | null {
  const t = url.trim().replace(/\.git$/, '').replace(/\/$/, '')
  const m = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)(?:\/(?:tree|blob)\/([^/]+)(?:\/(.+))?)?$/i.exec(t)
  if (!m) {
    const kisa = /^([\w.-]+)\/([\w.-]+)$/.exec(t)
    return kisa ? { sahip: kisa[1]!, depo: kisa[2]! } : null
  }
  let yol = m[4]
  if (yol && /(^|\/)SKILL\.md$/i.test(yol)) yol = yol.replace(/\/?SKILL\.md$/i, '')
  return { sahip: m[1]!, depo: m[2]!, ref: m[3], yol: yol || undefined }
}

/** Skill klasörünün dışına çıkabilecek yolları ("..", mutlak yol, sürücü adı) reddeder. */
export function guvenliYol(yol: string): boolean {
  return yol !== '' && !/^[\\/]|^[a-z]:|\0/i.test(yol) && !yol.split(/[\\/]/).some(p => p === '..' || p === '.' || p === '')
}

export type DepoBilgisi = { varsayilanDal: string; lisans: string; guncelleme: string; aciklama: string; yildiz: number }

async function jsonGetir($: $, url: string): Promise<unknown> {
  const r = await $.http.fetch(url, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'better-claude' },
    timeoutMs: 15_000,
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return JSON.parse(r.text) as unknown
}

export async function hamGetir($: $, a: DepoAdresi, ref: string, yol: string): Promise<string | null> {
  const url = `https://raw.githubusercontent.com/${a.sahip}/${a.depo}/${encodeURIComponent(ref)}/${yol
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`
  const r = await $.http.fetch(url, { headers: { 'User-Agent': 'better-claude' }, timeoutMs: 15_000 })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`İndirilemedi (HTTP ${r.status}): ${yol}`)
  return r.text
}

/** Depo bilgisi: arama API'si (kimlik gerektirmez) üzerinden lisans ve son güncelleme. */
export async function depoBilgisi($: $, a: DepoAdresi): Promise<DepoBilgisi> {
  const bos: DepoBilgisi = { varsayilanDal: a.ref ?? 'main', lisans: 'bilinmiyor', guncelleme: 'bilinmiyor', aciklama: '', yildiz: 0 }
  try {
    const d = (await jsonGetir($, `https://api.github.com/search/repositories?q=repo:${a.sahip}/${a.depo}`)) as {
      items?: { default_branch: string; pushed_at: string; description: string | null; stargazers_count: number; license: { spdx_id: string } | null }[]
    }
    const i = d.items?.[0]
    if (!i) return bos
    return {
      varsayilanDal: a.ref ?? i.default_branch,
      lisans: i.license?.spdx_id && i.license.spdx_id !== 'NOASSERTION' ? i.license.spdx_id : 'belirtilmemiş',
      guncelleme: i.pushed_at.slice(0, 10),
      aciklama: i.description ?? '',
      yildiz: i.stargazers_count,
    }
  } catch {
    return bos
  }
}

/** Depodaki tüm dosyaları listeler (ağaç API'si); olmazsa null. */
async function agac($: $, a: DepoAdresi, ref: string): Promise<{ yollar: string[]; sha: string } | null> {
  try {
    const d = (await jsonGetir(
      $,
      `https://api.github.com/repos/${a.sahip}/${a.depo}/git/trees/${encodeURIComponent(ref)}?recursive=1`,
    )) as { sha: string; tree: { path: string; type: string; size?: number }[] }
    return { yollar: d.tree.filter(t => t.type === 'blob').map(t => t.path), sha: d.sha.slice(0, 12) }
  } catch {
    return null
  }
}

/** SKILL.md içinde adı geçen göreli dosyaları bulur (ağaç API'si yoksa yedek yol). */
function anilanDosyalar(skillMd: string): string[] {
  const s = new Set<string>()
  for (const m of skillMd.matchAll(/\]\(([^)\s#]+)\)/g)) s.add(m[1]!)
  for (const m of skillMd.matchAll(/`((?:scripts|reference|references|templates|assets|examples)\/[\w./-]+)`/g)) s.add(m[1]!)
  for (const m of skillMd.matchAll(/\b([\w-]+\.(?:md|py|sh|js|ts|json|txt|yaml|yml))\b/g)) if (!m[1]!.includes('SKILL')) s.add(m[1]!)
  return [...s].map(y => y.replace(/^\.\//, '')).filter(y => !/^(https?:|mailto:)/.test(y) && guvenliYol(y)).slice(0, 30)
}

export type SkillAdayi = {
  ad: string
  aciklama: string
  klasor: string
  dosyalar: Record<string, string>
  tamListe: boolean
  ref: string
}

/** Bir depodaki skill klasörlerini bulur ve dosyalarını indirir (en fazla 3 aday). */
export async function skilleriBul($: $, a: DepoAdresi, istek: string): Promise<{ adaylar: SkillAdayi[]; bilgi: DepoBilgisi }> {
  const bilgi = await depoBilgisi($, a)
  const ref = a.ref ?? bilgi.varsayilanDal
  const liste = await agac($, a, ref)
  let klasorler: string[] = []
  if (liste) {
    klasorler = liste.yollar
      .filter(y => /(^|\/)SKILL\.md$/.test(y))
      .map(y => (y.includes('/') ? ustKlasor(y) : ''))
      .filter(k => !a.yol || k === a.yol || k.startsWith(a.yol + '/'))
  }
  const kelimeler = istek.toLowerCase().split(/[^a-z0-9çğıöşü]+/).filter(k => k.length > 2)
  if (!liste) {
    // Dosya listesi alınamadı: yaygın skill yerlerini dene.
    klasorler = a.yol
      ? [a.yol]
      : ['', ...kelimeler.flatMap(k => [`skills/${k}`, k, `.claude/skills/${k}`, `plugins/${k}/skills/${k}`])]
  }
  const puan = (k: string) => kelimeler.filter(w => k.toLowerCase().includes(w)).length
  klasorler = [...new Set(klasorler)].sort((x, y) => puan(y) - puan(x)).slice(0, 12)

  const adaylar: SkillAdayi[] = []
  for (const klasor of klasorler) {
    if (adaylar.length >= 3) break
    const skillYolu = klasor ? `${klasor}/SKILL.md` : 'SKILL.md'
    const skillMd = await hamGetir($, a, ref, skillYolu)
    if (skillMd === null) continue
    const fm = frontmatter(skillMd)
    const aciklama = fm['description'] ?? ''
    if (kelimeler.length > 0 && !a.yol && klasorler.length > 1) {
      const metin = `${klasor} ${fm['name'] ?? ''} ${aciklama}`.toLowerCase()
      if (!kelimeler.some(w => metin.includes(w))) continue
    }
    const dosyalar: Record<string, string> = { 'SKILL.md': skillMd }
    let tamListe = false
    let goreli: string[]
    if (liste) {
      const on = klasor ? klasor + '/' : ''
      goreli = liste.yollar.filter(y => y.startsWith(on) && y !== skillYolu).map(y => y.slice(on.length))
      // Kök skill'de tüm depoyu almamak için sadece SKILL.md'nin andığı dosyalar.
      if (!klasor) goreli = goreli.filter(g => anilanDosyalar(skillMd).includes(g))
      tamListe = Boolean(klasor)
    } else {
      goreli = anilanDosyalar(skillMd)
    }
    let toplam = skillMd.length
    for (const g of goreli.slice(0, 60)) {
      if (ikiliMi(g)) {
        dosyalar[g] = '\u0000ikili dosya'
        continue
      }
      const icerik = await hamGetir($, a, ref, klasor ? `${klasor}/${g}` : g)
      if (icerik === null) continue
      toplam += icerik.length
      if (toplam > 2_000_000) throw new Error('Skill çok büyük (2 MB üstü), kurmadım.')
      dosyalar[g] = icerik
    }
    adaylar.push({ ad: (fm['name'] || klasor.split('/').pop() || a.depo).replace(/[^\w.-]/g, '-'), aciklama, klasor, dosyalar, tamListe, ref })
  }
  return { adaylar, bilgi }
}

export function skillOnerisi(a: DepoAdresi, bilgi: DepoBilgisi, s: SkillAdayi, gerekce: string): Oneri {
  const ikili = Object.entries(s.dosyalar).filter(([, v]) => v.startsWith('\u0000')).map(([k]) => k)
  const metinler = Object.fromEntries(Object.entries(s.dosyalar).filter(([, v]) => !v.startsWith('\u0000')))
  const sonuc = incele(metinler)
  const uyarilar = [...sonuc.uyarilar]
  if (ikili.length) uyarilar.push(`⚠️ İncelenemeyen ikili dosya: ${ikili.join(', ')}`)
  if (!s.tamListe) uyarilar.push('ℹ️ Dosya listesi alınamadı; sadece SKILL.md ve andığı dosyalar kurulur.')
  const fm = frontmatter(s.dosyalar['SKILL.md'] ?? '')
  const sabit = Math.ceil(((fm['name'] ?? s.ad).length + (fm['description'] ?? '').length) / 4) + 4
  return {
    id: `gh:${a.sahip}/${a.depo}/${s.klasor || '.'}`,
    ad: s.ad,
    tur: 'skill',
    neIse: kisalt(s.aciklama || bilgi.aciklama || 'Açıklama yok', 160),
    kaynak: `github.com/${a.sahip}/${a.depo}${s.klasor ? '/tree/' + s.ref + '/' + s.klasor : ''}`,
    kaynakTur: 'github',
    lisans: fm['license'] ? `${bilgi.lisans} (skill: ${kisalt(fm['license'], 60)})` : bilgi.lisans,
    guncelleme: bilgi.guncelleme,
    token: `≈${sabit} token/sohbet (tahmini; içerik sadece kullanılınca yüklenir)`,
    uyarilar,
    tehlikeli: sonuc.tehlikeli || ikili.length > 0,
    kurulum: { yol: 'github-skill', depo: `${a.sahip}/${a.depo}`, ref: s.ref, klasor: s.klasor, dosyalar: Object.keys(s.dosyalar), tamListe: s.tamListe },
    gerekce,
  }
}

/** Skill'i SADECE açık projenin .claude/skills klasörüne kurar; aynı ad varsa yazmaz. */
export async function skillKur(
  $: $,
  proje: string,
  oneri: Oneri,
): Promise<{ klasor: string; dosyalar: KuruluDosya[] }> {
  if (oneri.kurulum.yol !== 'github-skill') throw new Error('Bu bir skill değil.')
  const k = oneri.kurulum
  if (/^\.*$/.test(oneri.ad) || !k.dosyalar.every(guvenliYol)) throw new Error(`"${oneri.ad}" skill klasörünün dışına yazmaya çalışıyor; kurmadım.`)
  const [sahip, depo] = k.depo.split('/') as [string, string]
  const a: DepoAdresi = { sahip, depo }
  const hedef = birlestir(proje, '.claude', 'skills', oneri.ad)
  if (await varMi($, hedef)) throw new Error(`Bu projede "${oneri.ad}" adında bir skill zaten var, üzerine yazmadım.`)
  const yazilan: KuruluDosya[] = []
  try {
    for (const g of k.dosyalar) {
      const icerik = await hamGetir($, a, k.ref, k.klasor ? `${k.klasor}/${g}` : g)
      if (icerik === null) continue
      // İndirilen içerik incelenenle aynı mı? (arada değişmişse yeniden incele)
      const r = incele({ [g]: icerik })
      if (r.tehlikeli) throw new Error(`${g} indirme sırasında değişmiş ve tehlikeli görünüyor; kurulumu durdurdum.`)
      const yol = birlestir(hedef, g)
      await $.fs.write(yol, icerik)
      yazilan.push({ yol, sha: await sha256(icerik) })
    }
    if (!yazilan.some(d => d.yol.endsWith('/SKILL.md'))) throw new Error('SKILL.md indirilemedi.')
  } catch (h) {
    // Yarıda kaldı: yazılanları geri al.
    await dosyalariKaldir($, hedef, yazilan)
    throw h
  }
  return { klasor: hedef, dosyalar: yazilan }
}

/**
 * Sadece bu eklentinin yazdığı ve SONRADAN DEĞİŞMEMİŞ dosyaları siler; boş
 * kalan klasörleri kaldırır. Değişmiş dosyaları listeler, dokunmaz.
 */
export async function dosyalariKaldir(
  $: $,
  klasor: string,
  dosyalar: KuruluDosya[],
): Promise<{ silinen: number; korunan: string[] }> {
  const korunan: string[] = []
  let silinen = 0
  for (const d of dosyalar) {
    try {
      if (!(await $.fs.exists(d.yol))) continue
      const icerik = await $.fs.read(d.yol)
      if ((await sha256(icerik)) !== d.sha) {
        korunan.push(d.yol)
        continue
      }
      await $.fs.remove(d.yol)
      silinen++
    } catch {
      korunan.push(d.yol)
    }
  }
  // Boş klasörleri derinden yukarı doğru kaldır (klasor dahil, üstü hariç).
  const klasorler = new Set<string>()
  for (const d of dosyalar) {
    let k = ustKlasor(d.yol)
    while (k.length >= klasor.length && k.startsWith(klasor)) {
      klasorler.add(k)
      if (k === klasor) break
      k = ustKlasor(k)
    }
  }
  for (const k of [...klasorler].sort((x, y) => y.length - x.length)) {
    try {
      if ((await $.fs.list(k)).length === 0) await $.fs.remove(k)
    } catch {
      /* boş değil ya da yok */
    }
  }
  // .claude/skills ve .claude boş kaldıysa onları da kaldır (doluysa dokunma).
  if (/[\\/]\.claude[\\/]skills[\\/][^\\/]+$/.test(klasor)) {
    for (const k of [ustKlasor(klasor), ustKlasor(ustKlasor(klasor))]) {
      try {
        if ((await $.fs.list(k)).length === 0) await $.fs.remove(k)
      } catch {
        break
      }
    }
  }
  return { silinen, korunan }
}

/** Bir GitHub eklenti deposunu (marketplace) inceler. */
export async function eklentiDeposunuIncele(
  $: $,
  a: DepoAdresi,
  eklentiAdi: string | null,
  gerekce: string,
): Promise<Oneri | null> {
  const bilgi = await depoBilgisi($, a)
  const ref = a.ref ?? bilgi.varsayilanDal
  const mkt = await hamGetir($, a, ref, '.claude-plugin/marketplace.json')
  if (mkt === null) return null
  let liste: { name: string; description?: string; source: unknown }[] = []
  try {
    liste = (JSON.parse(mkt) as { plugins?: typeof liste }).plugins ?? []
  } catch {
    return null
  }
  const e = liste.find(p => !eklentiAdi || p.name === eklentiAdi) ?? liste[0]
  if (!e) return null
  const kaynak = typeof e.source === 'string' ? e.source.replace(/^\.\//, '').replace(/\/$/, '') : null
  const on = kaynak ? kaynak + '/' : ''
  const incelenecek: Record<string, string> = { 'marketplace.json': mkt }
  const agacListe = await agac($, a, ref)
  const yollar = agacListe
    ? agacListe.yollar.filter(y => kaynak === null || kaynak === '' || y.startsWith(on)).filter(y => /\.(json|md|sh|py|js|mjs|cjs|ts|tsx)$/.test(y)).slice(0, 60)
    : [`${on}.claude-plugin/plugin.json`, `${on}hooks/hooks.json`, `${on}README.md`]
  for (const y of yollar) {
    const icerik = await hamGetir($, a, ref, y)
    if (icerik !== null) incelenecek[y] = icerik
  }
  const sonuc = incele(incelenecek)
  const hooks = Object.keys(incelenecek).filter(y => y.includes('hooks/'))
  const uyarilar = [...sonuc.uyarilar]
  if (hooks.length) uyarilar.push(`ℹ️ Her mesajda çalışan kancalar (hooks) içeriyor: ${hooks.slice(0, 3).join(', ')}`)
  if (!agacListe) uyarilar.push('ℹ️ Tüm dosyalar listelenemedi; sadece ana dosyalar incelendi.')
  const metin = Object.values(incelenecek).join('\n')
  const nodeGerekir = /\bnode\b|\bnpx\b|\.m?js\b/.test(metin)
  if (nodeGerekir) uyarilar.push('ℹ️ Node.js gerektiriyor.')
  return {
    id: `ghp:${a.sahip}/${a.depo}:${e.name}`,
    ad: e.name,
    tur: 'eklenti',
    neIse: kisalt(e.description ?? bilgi.aciklama ?? '', 160),
    kaynak: `github.com/${a.sahip}/${a.depo}`,
    kaynakTur: 'github',
    lisans: bilgi.lisans,
    guncelleme: bilgi.guncelleme,
    token: 'kurulunca ölçülür (claude plugin details)',
    uyarilar,
    tehlikeli: sonuc.tehlikeli,
    kurulum: { yol: 'github-eklenti', depo: `${a.sahip}/${a.depo}`, eklenti: e.name },
    gerekce,
  }
}
