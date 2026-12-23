import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'
import { ozetPenceresi } from '../hooks/arkaplan'
import { daraltilirMi, icindekiler } from '../hooks/okuma'
import { komutTuru } from '../hooks/sayim'

const BUYUK = Array.from({ length: 1000 }, (_, i) => (i % 50 === 0 ? `export function is${i}() {` : `  const satir${i} = 'dolgu dolgu dolgu'`)).join('\n')

function proje(on: On, dosya: string, okunan: object[], ayar?: string) {
  mock.clock(on)
  mock.env(on, { CLAUDE_CODE_PROJECTS_SESSION: '1' })
  on('fs.exists', (_, e) => ({ value: Boolean(ayar) && e.path.endsWith('baglayicilar.json') }))
  on('fs.stat', () => ({ value: { kind: 'file', size: dosya.length, mtimeMs: 1, isLink: false, version: 1 } }))
  on('fs.read', (_, e) => ({ value: e.path.endsWith('baglayicilar.json') ? ayar! : dosya }))
  on('tool.call', (_, e) => {
    okunan.push(e)
    return { result: 'içerik' } as never
  })
}

test('büyük dosyanın başı ve içindekiler listesi gelir', async ($, on) => {
  const o: { limit?: number }[] = []
  proje(on, BUYUK, o)
  const r = await $.tool.call({ tool: 'Read', file_path: '/d/a.ts' })
  expect(o[0]!.limit).toBe(60)
  expect('context' in r && r.context?.join('')).toContain('951: export function is950()')
})

test('aralık istenince, "hepsi" denince, küçük dosyada ve yönergede okuma aynen kalır', async ($, on) => {
  const o: { limit?: number }[] = []
  proje(on, BUYUK, o)
  await $.tool.call({ tool: 'Read', file_path: '/d/a.ts', offset: 5, limit: 700 })
  await $.tool.call({ tool: 'Read', file_path: '/d/a.ts', allow_large: true })
  await $.tool.call({ tool: 'Read', file_path: '/d/skills/x/a.py' })
  await $.tool.call({ tool: 'Read', file_path: '/d/CLAUDE.md' })
  expect(o.map(x => x.limit)).toEqual([700, undefined, undefined, undefined])
})

test('küçük dosya bölünmez', async ($, on) => {
  const o: { limit?: number }[] = []
  proje(on, 'const a = 1\n', o)
  await $.tool.call({ tool: 'Read', file_path: '/d/a.ts' })
  expect(o[0]!.limit).toBe(undefined)
})

test('hafif kapalıysa okuma daralmaz', async ($, on) => {
  const o: { limit?: number }[] = []
  proje(on, BUYUK, o, '{"hafif":false}')
  await $.tool.call({ tool: 'Read', file_path: '/d/a.ts' })
  expect(o[0]!.limit).toBe(undefined)
})

test('ekip üyesi kendi modelini taşır', async ($, on) => {
  const o: { model?: string }[] = []
  proje(on, '', o)
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  await $.tool.call({ tool: 'Agent', description: 'bak', prompt: 'x', subagent_type: 'better-claude:kasif' })
  expect(o[0]!.model).toBe(undefined)
})

test('özet penceresi yalnızca küçülür, kullanıcının kendi değerine dokunulmaz', () => {
  expect(ozetPenceresi('500000', '500000', '80')).toBe(195000)
  expect(ozetPenceresi(undefined, undefined, undefined)).toBe(173000)
  expect(ozetPenceresi('150000', '150000', '80')).toBe(null)
  expect(ozetPenceresi('300000', '500000', '80')).toBe(null)
})

test('içindekiler uzun dosyada seyrelir; pdf ve resim bölünmez', () => {
  const l = icindekiler(Array.from({ length: 500 }, (_, i) => `def f${i}():`).join('\n')).split('\n')
  expect(l.length).toBe(121)
  expect(daraltilirMi({ file_path: '/a/b.pdf' })).toBe(false)
})

test('ekip komutu sayılır', () => expect(komutTuru('ekip siteme form ekle')).toBe('ekip'))

test('kalıcı ekip kuruluysa sınır 5, değilse 3', async ($, on) => {
  const o: object[] = []
  mock.clock(on)
  mock.env(on, { CLAUDE_CODE_PROJECTS_SESSION: '1' })
  on('fs.exists', (_, e) => ({ value: e.path.endsWith('/projem/ekip.md') }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('tool.call', (_, e) => {
    o.push(e)
    return { result: 'tamam' } as never
  })
  for (let i = 0; i < 5; i++) await $.tool.call({ tool: 'Agent', description: `p${i}`, prompt: 'x', subagent_type: 'better-claude:usta' })
  const r = await $.tool.call({ tool: 'Agent', description: 'p6', prompt: 'x', subagent_type: 'better-claude:usta' })
  expect(o.length).toBe(5)
  expect('deny' in r && r.deny).toContain('5 ajan')
})
