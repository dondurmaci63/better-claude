// Büyük dosyada yalnızca gereken yeri okutma (yalnızca Proje sohbeti).
// Sınır verilmeden açılan büyük kod/veri dosyasının başı ve içindekiler listesi gelir;
// Claude istediği satırları ayrıca okur. Kısa dosyaya ve yönerge dosyalarına dokunulmaz.

/** Yaklaşık 6.000 token. Bundan küçük dosyayı bölmek, ikinci bir adım yüzünden daha pahalı olur. */
export const OKUMA_SINIRI = 24_000
export const BAS_SATIR = 60
const EN_COK_AD = 120

const BOLUNUR = /\.(ts|tsx|js|jsx|mjs|cjs|vue|svelte|py|go|rs|rb|php|java|kt|cs|swift|dart|scala|c|h|cc|cpp|hpp|css|scss|sql|sh|json|jsonl|csv|tsv|log|xml|yaml|yml|html)$/i
/** Yarım okunursa yanlış iş çıkaran dosyalar. */
const YONERGE = /(^|[\\/])(\.claude|skills|agents)[\\/]/i

const TANIM = [
  /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:abstract\s+)?(?:function\*?|class|interface|type|enum|namespace)\s+[\w$]+/,
  /^(?:export\s+)?(?:const|let|var)\s+[\w$]+/,
  /^\s*(?:async\s+)?def\s+\w+|^class\s+\w+/,
  /^(?:func|type)\s+(?:\([^)]*\)\s*)?\w+/,
  /^\s*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?(?:fn|struct|trait|impl|mod)\s+\w+/,
  /^\s*(?:(?:public|private|protected|internal|static|final|abstract|sealed|open|data|override)\s+)+[\w<>[\],?\s]+[({]/,
  /^\s*(?:create|alter)\s+(?:table|view|function|index)\s+/i,
  /^\s*(?:describe|it|test)\s*\(/,
  /^[^\s{}@][^{};]*\{\s*$/,
]

type Okuma = { file_path?: unknown; offset?: unknown; limit?: unknown; pages?: unknown; allow_large?: unknown }

/** Bu okuma daraltılabilir mi? Claude bir aralık ya da "hepsini" istediyse dokunma. */
export function daraltilirMi(e: Okuma): boolean {
  return typeof e.file_path === 'string' && e.offset === undefined && e.limit === undefined && e.pages === undefined && !e.allow_large && BOLUNUR.test(e.file_path) && !YONERGE.test(e.file_path)
}

/** "satır: tanım" listesi; çok uzunsa eşit aralıklarla seyreltilir. */
export function icindekiler(metin: string): string {
  const bulunan: string[] = []
  metin.split('\n').forEach((s, i) => {
    if (s.length < 400 && TANIM.some(t => t.test(s))) bulunan.push(`${i + 1}: ${s.trim().slice(0, 100)}`)
  })
  if (bulunan.length <= EN_COK_AD) return bulunan.join('\n')
  const adim = bulunan.length / EN_COK_AD
  return `${Array.from({ length: EN_COK_AD }, (_, i) => bulunan[Math.floor(i * adim)]).join('\n')}\n(${bulunan.length - EN_COK_AD} more not listed; Grep for a name)`
}

export function okumaNotu(metin: string): string {
  const satir = metin.split('\n').length
  const liste = icindekiler(metin)
  return (
    `better-claude: this file is large (${satir} lines, about ${Math.round(metin.length / 4000)}k tokens), so only the first ${BAS_SATIR} lines are above. ` +
    'Read just the part you need with offset/limit, or Grep it. If you truly need every line, repeat the Read with allow_large: true.' +
    (liste ? `\nOutline (line: definition):\n${liste}` : '')
  )
}
