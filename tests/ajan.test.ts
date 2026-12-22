import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

function zemin(on: On, kayit: { model?: string; tool: string }[], limit = 30, soruCevabi = 'Hayır') {
  mock.clock(on)
  mock.env(on, { TOKEN_YARDIMCISI_EV: '/ev' })
  on('fs.exists', () => ({ value: false }))
  on('fs.list', () => ({ value: [] }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [{ kind: 'five_hour', percentUsed: limit }] } }))
  // Motorun yerine geçen alt kanca: aracı "çalıştırır" ve gelen girdiyi kaydeder.
  on('tool.call', (_, e) => {
    if (e.tool === 'AskUserQuestion') {
      const q = e.questions[0]!.question
      return { result: { questions: e.questions, answers: { [q]: soruCevabi } } }
    }
    kayit.push({ tool: String(e.tool), model: (e as { model?: string }).model })
    return { result: 'tamam' }
  })
}

test('ajana açıkça ucuz model seçilir: okuyucu → haiku, diğer → sonnet', async ($, on) => {
  const k: { model?: string; tool: string }[] = []
  zemin(on, k)
  await $.tool.call({ tool: 'Agent', description: 'kod tabanını tara', prompt: 'oku', subagent_type: 'Explore' })
  await $.tool.call({ tool: 'Agent', description: 'testi düzelt', prompt: 'yaz', subagent_type: 'general-purpose' })
  expect(k.map(x => x.model)).toEqual(['haiku', 'sonnet'])
})

test('3 ajana kadar sormaz; 4. için kullanıcıya sorar, hayır derse açmaz', async ($, on) => {
  const k: { model?: string; tool: string }[] = []
  zemin(on, k)
  for (let i = 1; i <= 3; i++) await $.tool.call({ tool: 'Agent', description: `parça ${i}`, prompt: 'x', model: 'haiku' })
  const dorduncu = await $.tool.call({ tool: 'Agent', description: 'parça 4', prompt: 'x', model: 'haiku' })
  expect(k.length).toBe(3)
  expect('deny' in dorduncu && dorduncu.deny).toContain('3 ajan')
})

test('4. ajan için kullanıcı evet derse açılır', async ($, on) => {
  const k: { model?: string; tool: string }[] = []
  zemin(on, k, 30, 'Evet, bu iş için izin ver')
  for (let i = 1; i <= 4; i++) await $.tool.call({ tool: 'Agent', description: `parça ${i}`, prompt: 'x', model: 'haiku' })
  expect(k.length).toBe(4)
})

test('limit azaldıysa yeni ajan açılmaz', async ($, on) => {
  const k: { model?: string; tool: string }[] = []
  zemin(on, k, 95)
  const r = await $.tool.call({ tool: 'Agent', description: 'x', prompt: 'x' })
  expect(k.length).toBe(0)
  expect('deny' in r && r.deny).toContain('Limit')
})

test('iki ajan aynı dosyaya yazamaz', async ($, on) => {
  const k: { model?: string; tool: string }[] = []
  zemin(on, k)
  const bir = await $.tool.call({ tool: 'Edit', file_path: '/p/a.ts', old_string: 'a', new_string: 'b', agentId: 'ajan-1' })
  const iki = await $.tool.call({ tool: 'Edit', file_path: '/p/a.ts', old_string: 'b', new_string: 'c', agentId: 'ajan-2' })
  const baska = await $.tool.call({ tool: 'Edit', file_path: '/p/b.ts', old_string: 'a', new_string: 'b', agentId: 'ajan-2' })
  expect('deny' in bir).toBe(false)
  expect('deny' in iki && iki.deny).toContain('başka bir ajan')
  expect('deny' in baska).toBe(false)
})
