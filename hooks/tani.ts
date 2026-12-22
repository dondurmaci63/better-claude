// Projeyi yapay zekâ kullanmadan, sadece dosya adlarından ve proje ayar
// dosyalarının ADLARINDAN tanır. Şifre/.env dosyalarını asla okumaz.
import type { EngineInterface } from 'claude-code'
import { birlestir, sha256 } from './ortak'

type $ = EngineInterface

export type Tani = {
  turler: string[]
  diller: Record<string, number>
  kodDosyasi: number
  pdfVar: boolean
  claudeMdSatir: number
  imza: string
  gitVar: boolean
}

const ATLA = new Set([
  'node_modules', '.git', '.hg', '.svn', 'venv', '.venv', 'env', '__pycache__', 'dist', 'build',
  'target', '.next', '.nuxt', 'vendor', '.idea', '.vscode', 'coverage', '.cache', 'Pods', 'bin', 'obj',
])

/** Asla açılmayan dosyalar (sadece adları sayılır). */
export function gizliMi(dosyaAdi: string): boolean {
  const a = dosyaAdi.toLowerCase()
  return (
    a === '.env' || a.startsWith('.env.') || a.endsWith('.pem') || a.endsWith('.key') ||
    a.includes('secret') || a.includes('credential') || a.includes('password') || a.includes('sifre') ||
    a === 'id_rsa' || a === '.npmrc' || a === '.pypirc' || a === '.netrc'
  )
}

const UZANTI_DIL: Record<string, string> = {
  py: 'python', pyi: 'python', ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript',
  mjs: 'javascript', cjs: 'javascript', go: 'go', rs: 'rust', java: 'java', kt: 'kotlin', kts: 'kotlin',
  rb: 'ruby', php: 'php', cs: 'csharp', swift: 'swift', c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp', hpp: 'cpp',
  lua: 'lua',
}

const AYAR_TUR: Record<string, string> = {
  'package.json': 'node', 'tsconfig.json': 'typescript', 'pyproject.toml': 'python',
  'requirements.txt': 'python', 'setup.py': 'python', 'Pipfile': 'python', 'go.mod': 'go',
  'Cargo.toml': 'rust', 'pom.xml': 'java', 'build.gradle': 'java', 'build.gradle.kts': 'kotlin',
  'Gemfile': 'ruby', 'composer.json': 'php', 'Package.swift': 'swift', 'CMakeLists.txt': 'cpp',
  'Dockerfile': 'docker', 'docker-compose.yml': 'docker', 'next.config.js': 'web', 'vite.config.ts': 'web',
  'index.html': 'web', 'Makefile': 'make',
}

type Bulgu = { ad: string; tur: 'file' | 'dir' | 'other'; mtime: number }

async function listele($: $, klasor: string): Promise<Bulgu[]> {
  try {
    const l = await $.fs.list(klasor)
    return l.map(e => ({ ad: e.name, tur: e.kind, mtime: e.mtimeMs }))
  } catch {
    return []
  }
}

/** En fazla 2 seviye ve 400 girdi tarar; içerik okumaz (CLAUDE.md satır sayısı hariç). */
export async function projeyiTani($: $, kok: string): Promise<Tani> {
  const diller: Record<string, number> = {}
  const turler = new Set<string>()
  let kodDosyasi = 0
  let pdfVar = false
  let sayac = 0
  const imzaParcalari: string[] = []

  const ust = await listele($, kok)
  const isle = (d: Bulgu, seviye: number) => {
    if (sayac++ > 400) return
    if (d.tur !== 'file') return
    const a = d.ad
    if (seviye === 0) {
      const t = AYAR_TUR[a]
      if (t) {
        turler.add(t)
        imzaParcalari.push(`${a}:${d.mtime}`)
      }
    }
    if (gizliMi(a)) return
    const uz = a.includes('.') ? a.slice(a.lastIndexOf('.') + 1).toLowerCase() : ''
    const dil = UZANTI_DIL[uz]
    if (dil) {
      diller[dil] = (diller[dil] ?? 0) + 1
      kodDosyasi++
    }
    if (uz === 'pdf') pdfVar = true
    if (['ipynb', 'csv', 'parquet'].includes(uz)) turler.add('veri')
    if (['md', 'docx', 'txt'].includes(uz) && seviye === 0) turler.add('belge')
  }
  for (const d of ust) isle(d, 0)
  imzaParcalari.push(...ust.map(d => `${d.tur[0]}:${d.ad}`).sort())
  for (const d of ust) {
    if (d.tur !== 'dir' || ATLA.has(d.ad) || d.ad.startsWith('.')) continue
    if (sayac > 400) break
    for (const alt of await listele($, birlestir(kok, d.ad))) isle(alt, 1)
  }

  for (const [dil, n] of Object.entries(diller)) if (n >= 1) turler.add(dil)
  if (kodDosyasi >= 15) turler.add('kod-agirlikli')

  let claudeMdSatir = 0
  const claudeMd = birlestir(kok, 'CLAUDE.md')
  try {
    if (await $.fs.exists(claudeMd)) claudeMdSatir = (await $.fs.read(claudeMd)).split('\n').length
  } catch {
    /* okunamadı */
  }
  const gitVar = ust.some(d => d.ad === '.git')
  const imza = (await sha256(imzaParcalari.join('|') + `|${kodDosyasi}|${pdfVar}`)).slice(0, 16)
  return { turler: [...turler].sort(), diller, kodDosyasi, pdfVar, claudeMdSatir, imza, gitVar }
}

export function turAciklamasi(t: Tani): string {
  const ana = Object.entries(t.diller).sort((a, b) => b[1] - a[1]).map(([d]) => d)
  if (ana.length > 0) return `${ana.slice(0, 2).join(' + ')} projesi`
  if (t.turler.includes('belge')) return 'belge klasörü'
  if (t.turler.length > 0) return t.turler.join(', ')
  return 'boş ya da tanınmayan klasör'
}
