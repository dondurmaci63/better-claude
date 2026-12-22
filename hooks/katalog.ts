// İhtiyaç → öneri. Önce resmi mağaza, sonra GitHub. Arama yapay zekâ kullanmaz.
import type { EngineInterface } from 'claude-code'
import { birlestir, gunFarki, jsonOku, kisalt, simdi, veriKlasoru } from './ortak'
import type { Oneri } from './kayit'
import type { Tani } from './tani'
import { adresCoz, eklentiDeposunuIncele, skilleriBul, skillOnerisi } from './github'

type $ = EngineInterface

const MAGAZA = 'claude-plugins-official'
const MAGAZA_URL = 'https://raw.githubusercontent.com/anthropics/claude-plugins-official/main/.claude-plugin/marketplace.json'

/** Otomatik önerilmeyecekler (kullanıcı adıyla isterse gösterilir). */
export const OTOMATIK_ONERME = ['context-mode', 'rtk', 'headroom', 'caveman']

export type KatalogGirdisi = {
  ad: string
  aciklama: string
  kategori: string
  ev: string
  kaynak: unknown
  lsp?: Record<string, { command: string; extensionToLanguage?: Record<string, string> }>
}

/** Resmi mağaza listesi; haftada bir yenilenir, internet yoksa eski kopya kullanılır. */
export async function katalog($: $): Promise<{ liste: KatalogGirdisi[]; eski: boolean }> {
  const yol = birlestir(await veriKlasoru($), 'katalog.json')
  const onbellek = await jsonOku($, yol)
  const kayitli = onbellek.durum === 'tamam' ? (onbellek.deger as { tarih?: string; liste?: KatalogGirdisi[] }) : null
  if (kayitli?.liste && gunFarki(kayitli.tarih) < 7) return { liste: kayitli.liste, eski: false }
  try {
    const r = await $.http.fetch(MAGAZA_URL, { timeoutMs: 20_000 })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    const ham = JSON.parse(r.text) as {
      plugins: { name: string; description?: string; category?: string; homepage?: string; source: unknown; lspServers?: KatalogGirdisi['lsp'] }[]
    }
    const liste = ham.plugins.map(p => ({
      ad: p.name,
      aciklama: kisalt(p.description ?? '', 220),
      kategori: p.category ?? '',
      ev: p.homepage ?? '',
      kaynak: p.source,
      lsp: p.lspServers,
    }))
    await $.fs.write(yol, JSON.stringify({ tarih: simdi(), liste }))
    return { liste, eski: false }
  } catch {
    if (kayitli?.liste) return { liste: kayitli.liste, eski: true }
    throw new Error('İnternete ulaşılamadı; mağaza listesi alınamadı.')
  }
}

const TR_EN: Record<string, string[]> = {
  pdf: ['pdf'], veritabani: ['database', 'sql', 'postgres'], 'veritabanı': ['database', 'sql', 'postgres'],
  test: ['test', 'testing', 'playwright'], tasarim: ['design', 'figma', 'ui'], 'tasarım': ['design', 'figma', 'ui'],
  excel: ['xlsx', 'spreadsheet', 'excel'], tablo: ['spreadsheet', 'xlsx'], word: ['docx', 'word'], sunum: ['pptx', 'presentation', 'slides'],
  'güvenlik': ['security'], guvenlik: ['security'], belge: ['document', 'docs'], dokuman: ['document', 'docs'],
  'doküman': ['document', 'docs'], resim: ['image'], 'görsel': ['image'], tarayici: ['browser'], 'tarayıcı': ['browser'],
  inceleme: ['review'], commit: ['commit', 'git'], dagitim: ['deploy'], 'dağıtım': ['deploy'], okuyan: [], okumak: [], bul: [],
}

const DOLGU = new Set(['bir', 'bu', 'için', 'icin', 'projeye', 'eklenti', 'eklentisi', 'skill', 'bana', 'ile', 've', 'olan', 'the', 'a', 'for', 'plugin', 'find'])

export function anahtarKelimeler(istek: string): string[] {
  const ham = istek.toLowerCase().split(/[^a-z0-9çğıöşü-]+/).filter(k => k.length > 1 && !DOLGU.has(k))
  const s = new Set<string>()
  for (const k of ham) {
    const kok = k.replace(/(yı|yi|yu|yü|ı|i|u|ü|leri|ları|ler|lar|den|dan|de|da)$/, '')
    const ceviri = TR_EN[k] ?? TR_EN[kok]
    if (ceviri) ceviri.forEach(c => s.add(c))
    else s.add(k)
  }
  return [...s]
}

function puanla(g: KatalogGirdisi, kelimeler: string[]): number {
  const ad = g.ad.toLowerCase()
  const metin = `${g.aciklama} ${g.kategori}`.toLowerCase()
  let p = 0
  for (const k of kelimeler) {
    if (ad === k) p += 10
    else if (ad.includes(k)) p += 5
    if (new RegExp(`\\b${k.replace(/[^\w-]/g, '')}\\b`).test(metin)) p += 2
  }
  return p
}

function resmiKaynak(g: KatalogGirdisi): string {
  if (typeof g.kaynak === 'string') return `resmi mağaza (anthropics/claude-plugins-official${g.kaynak.replace(/^\./, '')})`
  const k = g.kaynak as { url?: string; repo?: string }
  return `resmi mağaza → ${k.url ?? k.repo ?? g.ev}`
}

export function resmiOneri(g: KatalogGirdisi, gerekce: string, token: string): Oneri {
  return {
    id: `resmi:${g.ad}`,
    ad: g.ad,
    tur: 'eklenti',
    neIse: g.aciklama || 'Açıklama yok',
    kaynak: resmiKaynak(g),
    kaynakTur: 'resmi',
    lisans: 'mağazada belirtilmemiş (sağlayıcının sayfasına bakın)',
    guncelleme: 'mağaza listesinde yok',
    token,
    uyarilar: [],
    tehlikeli: false,
    kurulum: { yol: 'resmi', eklenti: `${g.ad}@${MAGAZA}` },
    gerekce,
  }
}

async function programVar($: $, komut: string): Promise<boolean> {
  try {
    const r = await $.process.run([komut, '--version'], { timeoutMs: 8000 })
    return r.exitCode === 0 || r.stdout.length + r.stderr.length > 0
  } catch {
    return false
  }
}

export async function nodeVar($: $): Promise<boolean> {
  try {
    return (await $.session.machine()).runtimes.includes('node')
  } catch {
    return false
  }
}

const DIL_LSP: Record<string, string> = {
  python: 'pyright-lsp', typescript: 'typescript-lsp', javascript: 'typescript-lsp', go: 'gopls-lsp',
  rust: 'rust-analyzer-lsp', java: 'jdtls-lsp', kotlin: 'kotlin-lsp', ruby: 'ruby-lsp', php: 'php-lsp',
  csharp: 'csharp-lsp', swift: 'swift-lsp', c: 'clangd-lsp', cpp: 'clangd-lsp', lua: 'lua-lsp',
}

export type Ihtiyac = { id: string; aciklama: string }

/**
 * Projede EKSİK olan ihtiyaçlar (yapay zekâ ve internet kullanmadan):
 * kurulu olanlar ve reddedilenler çıkarılır.
 */
export async function eksikIhtiyaclar(
  $: $,
  t: Tani,
  kurulular: string[],
  reddedilen: string[],
  agaGerekmeden = true,
): Promise<Ihtiyac[]> {
  const sonuc: Ihtiyac[] = []
  const var_ = (ad: string) => kurulular.some(k => k === ad || k.startsWith(ad + '@'))
  const anaDil = Object.entries(t.diller).sort((a, b) => b[1] - a[1])[0]
  if (anaDil && anaDil[1] >= 3) {
    const lsp = DIL_LSP[anaDil[0]]
    if (lsp && !var_(lsp) && !reddedilen.includes(`resmi:${lsp}`)) {
      sonuc.push({ id: `lsp:${lsp}`, aciklama: `${anaDil[0]} için kod zekâsı (LSP)` })
    }
  }
  if (t.pdfVar && !var_('pdf') && !reddedilen.some(r => r.includes('pdf'))) {
    sonuc.push({ id: 'ara:pdf', aciklama: 'PDF dosyalarını okuma' })
  }
  if (t.turler.includes('kod-agirlikli') && !var_('ponytail') && !reddedilen.includes('ghp:DietrichGebert/ponytail:ponytail')) {
    if (!agaGerekmeden || (await nodeVar($))) sonuc.push({ id: 'ponytail', aciklama: 'Kısa ve yalın kod yazdırma (ponytail)' })
  }
  return sonuc
}

/** İhtiyaçları somut önerilere çevirir (en fazla 3). İnternet kullanır. */
export async function ihtiyactanOneriye($: $, ihtiyaclar: Ihtiyac[], reddedilen: string[]): Promise<{ oneriler: Oneri[]; notlar: string[] }> {
  const oneriler: Oneri[] = []
  const notlar: string[] = []
  for (const i of ihtiyaclar) {
    if (oneriler.length >= 3) break
    try {
      if (i.id.startsWith('lsp:')) {
        const ad = i.id.slice(4)
        const { liste } = await katalog($)
        const g = liste.find(x => x.ad === ad)
        if (!g) continue
        const komut = Object.values(g.lsp ?? {})[0]?.command
        if (komut && !(await programVar($, komut))) {
          notlar.push(`${ad} önerilmedi: gereken "${komut}" programı kurulu değil.`)
          continue
        }
        oneriler.push(resmiOneri(g, i.aciklama, '0 token (LSP sohbete metin eklemez)'))
      } else if (i.id === 'ponytail') {
        if (!(await nodeVar($))) {
          notlar.push('ponytail önerilmedi: Node.js kurulu değil.')
          continue
        }
        const o = await eklentiDeposunuIncele($, { sahip: 'DietrichGebert', depo: 'ponytail' }, 'ponytail', i.aciklama)
        if (o && !o.tehlikeli) oneriler.push(o)
        else if (o) notlar.push(`ponytail önerilmedi: ${o.uyarilar[0] ?? 'inceleme geçmedi'}`)
      } else if (i.id.startsWith('ara:')) {
        const r = await ara($, i.id.slice(4), reddedilen, 1)
        oneriler.push(...r.oneriler)
        notlar.push(...r.notlar)
      }
    } catch (h) {
      notlar.push(`${i.aciklama}: ${String(h).slice(0, 100)}`)
    }
  }
  const tek = oneriler.filter((o, i) => oneriler.findIndex(x => x.id === o.id) === i)
  return { oneriler: tek.slice(0, 3), notlar }
}

/**
 * Serbest istekle arama: önce resmi mağaza, yoksa GitHub (skill ve eklenti).
 * GitHub bağlantısı verilirse doğrudan onu inceler.
 */
function agHatasi(h: unknown, ne: string): string {
  const m = h instanceof Error ? h.message : String(h)
  return /fetch|network|refused|ECONN|timed? ?out|HTTP 5|ENOTFOUND|İnternet/i.test(m) ? `İnternete ulaşılamadı (${ne}).` : `${ne}: ${m.slice(0, 120)}`
}

export async function ara($: $, istek: string, reddedilen: string[], enFazla = 3, githubUrl?: string): Promise<{ oneriler: Oneri[]; notlar: string[] }> {
  const notlar: string[] = []
  const oneriler: Oneri[] = []
  const ekle = (...o: Oneri[]) => {
    for (const x of o) if (!oneriler.some(y => y.id === x.id)) oneriler.push(x)
  }
  const acikca = OTOMATIK_ONERME.filter(y => istek.toLowerCase().includes(y))

  const url = githubUrl ?? /(https?:\/\/)?github\.com\/[\w.-]+\/[\w.-]+[^\s)]*/i.exec(istek)?.[0]
  if (url) {
    const a = adresCoz(url)
    if (!a) return { oneriler, notlar: ['GitHub adresini anlayamadım.'] }
    const eklenti = a.yol ? null : await eklentiDeposunuIncele($, a, null, 'Verdiğin GitHub bağlantısı')
    if (eklenti) ekle(eklenti)
    else {
      const { adaylar, bilgi } = await skilleriBul($, a, istek)
      for (const s of adaylar.slice(0, enFazla)) ekle(skillOnerisi(a, bilgi, s, 'Verdiğin GitHub bağlantısı'))
    }
    if (oneriler.length === 0) notlar.push('Bu bağlantıda kurulabilir bir eklenti ya da skill (SKILL.md) bulamadım.')
    return { oneriler, notlar }
  }

  const kelimeler = anahtarKelimeler(istek)
  if (kelimeler.length === 0) return { oneriler, notlar: ['Ne aradığını anlayamadım; biraz daha açık yazar mısın?'] }

  // 1) Resmi mağaza
  try {
    const { liste, eski } = await katalog($)
    if (eski) notlar.push('İnternete ulaşılamadı; mağazanın kayıtlı eski listesi kullanıldı.')
    const puanli = liste
      .filter(g => !reddedilen.includes(`resmi:${g.ad}`))
      .filter(g => !OTOMATIK_ONERME.some(y => g.ad.includes(y)) || acikca.length > 0)
      .map(g => ({ g, p: puanla(g, kelimeler) }))
      .filter(x => x.p >= 5)
      .sort((a, b) => b.p - a.p)
    for (const { g } of puanli.slice(0, enFazla)) {
      ekle(resmiOneri(g, `"${istek}" isteğine uyuyor`, g.lsp ? '0 token (LSP)' : 'kurulunca ölçülür'))
    }
  } catch (h) {
    notlar.push(agHatasi(h, 'Mağaza listesi alınamadı'))
  }
  if (oneriler.length >= enFazla) return { oneriler: oneriler.slice(0, enFazla), notlar }

  // 2) Anthropic'in resmi skill deposu (anthropics/skills)
  try {
    const a = { sahip: 'anthropics', depo: 'skills' }
    const { adaylar, bilgi } = await skilleriBul($, a, kelimeler.join(' '))
    for (const s of adaylar) {
      if (oneriler.length >= enFazla) break
      const o = skillOnerisi(a, bilgi, s, `"${istek}" isteğine uyuyor (Anthropic'in resmi skill deposu)`)
      if (!reddedilen.includes(o.id) && !o.tehlikeli) ekle(o)
    }
  } catch {
    /* sonraki kaynağa geç */
  }
  if (oneriler.length >= enFazla) return { oneriler: oneriler.slice(0, enFazla), notlar }

  // 3) GitHub: SKILL.md içeren depolar
  try {
    const q = encodeURIComponent(`${kelimeler.slice(0, 3).join(' ')} SKILL.md claude in:name,description,readme`)
    const r = await $.http.fetch(`https://api.github.com/search/repositories?q=${q}&sort=stars&per_page=6`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'token-yardimcisi' },
      timeoutMs: 15_000,
    })
    if (!r.ok) throw new Error(`GitHub araması yapılamadı (HTTP ${r.status}).`)
    const d = JSON.parse(r.text) as { items?: { full_name: string }[] }
    for (const it of d.items ?? []) {
      if (oneriler.length >= enFazla) break
      if (OTOMATIK_ONERME.some(y => it.full_name.toLowerCase().includes(y)) && acikca.length === 0) continue
      const a = adresCoz(it.full_name)
      if (!a) continue
      try {
        const { adaylar, bilgi } = await skilleriBul($, a, kelimeler.join(' '))
        for (const s of adaylar) {
          if (oneriler.length >= enFazla) break
          const o = skillOnerisi(a, bilgi, s, `"${istek}" isteğine uyuyor`)
          if (reddedilen.includes(o.id)) continue
          if (o.tehlikeli) {
            notlar.push(`${o.ad} (${o.kaynak}) önerilmedi: ${o.uyarilar.find(u => u.startsWith('⚠️')) ?? 'güvenlik incelemesini geçmedi'}`)
            continue
          }
          ekle(o)
        }
      } catch {
        /* bu depo atlanır */
      }
    }
  } catch (h) {
    notlar.push(agHatasi(h, 'GitHub’da arama yapamadım'))
  }
  if (oneriler.length === 0) notlar.push('Uygun bir eklenti ya da skill bulamadım.')
  return { oneriler, notlar }
}
