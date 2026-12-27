import { expect, mock, test } from 'claude-code/testing'
import type { On, SessionContextUsage, SessionMeasureInput, SessionRateLimit } from 'claude-code'
import { SAGLAYICILAR, windowsBetigi } from '../hooks/limit'

// Sahte dosya sistemi: gerçek klasörlere dokunmaz.
const EV = '/ev'
const A = '/projeler/Proje Çalışma A'
const B = '/projeler/Proje B'

function kayitlar() {
  const p = (ad: string, kurulan: unknown[]) => ({
    ad, turler: ['python'], imza: 'x', sonAnaliz: '2026-12-20T10:00:00Z', oneriler: [], bekleyenPlan: [],
    reddedilen: [], kurulanlar: kurulan, degisiklikler: [], yedekler: [], notlar: [],
  })
  return {
    surum: 1,
    projeler: {
      [A]: p('Proje Çalışma A', [{ id: 'resmi:pyright-lsp', ad: 'pyright-lsp', tur: 'eklenti', kaynak: 'resmi', surum: 'son', tarih: '2026-12-01', eklentiKimligi: 'pyright-lsp@claude-plugins-official' }]),
      [B]: p('Proje B', []),
      '/silinmis/proje': p('Eski Proje', []),
    },
    genel: { degisiklikler: [], yedekler: [], bekleyenPlan: [] },
  }
}

function sahteFs(on: On, dosyalar: Map<string, string>, baglam: SessionContextUsage = { window: 200000, tokens: 50000, percent: 25 }, limitler: SessionRateLimit[] = [{ kind: 'five_hour', percentUsed: 30 }]) {
  on('env.get', (_, e) => ({ value: e.name === 'TOKEN_YARDIMCISI_EV' ? EV : undefined }))
  on('fs.exists', (_, e) => ({ value: dosyalar.has(e.path) || [...dosyalar.keys()].some(k => k.startsWith(e.path + '/')) }))
  on('fs.read', (_, e) => {
    const v = dosyalar.get(e.path)
    if (v === undefined) throw new Error('ENOENT')
    return { value: v }
  })
  on('fs.stat', (_, e) => ({ value: { kind: 'file', size: (dosyalar.get(e.path) ?? '').length, mtimeMs: 1, isLink: false, version: 1 } }))
  on('fs.write', (_, e) => {
    dosyalar.set(e.path, 'text' in e ? String(e.text) : '')
    return { value: { isSet: true, version: 2 } }
  })
  on('fs.list', () => ({ value: [] }))
  on('session.usage', () => ({
    value: { startedAt: 0, context: baglam, rateLimits: limitler },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  on('command.register', () => ({ value: { command: 'bc' } }))
  on('tool.register', (_, e) => ({ value: { tool: `mcp__better-claude__${e.name}` } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
}

const BAND = { plugin: 'better-claude', component: 'AbovePrompt', requestId: 'band', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 3, bodyColumns: 80, scroll: { offset: 0, bodyRows: 3 }, view: {} } } as const
const PANEL = { plugin: 'better-claude', component: 'Pane', requestId: 'better-claude', props: { title: 'Better-Claude', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } } as const

test('tuş ve sayaçlar her ekranda görünür, bilgi yoksa sayı uydurmaz', async ($, on) => {
  const d = new Map([[`${EV}/.claude/token-yardimcisi/projeler.json`, JSON.stringify(kayitlar())]])
  sahteFs(on, d)
  mock.clock(on)
  await $.session.start({ cwd: A, surface: 'desktop', isInteractive: true })
  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.find({ key: 'analiz' }))?.text).toContain('Projemi analiz et')
    const sayac = await ui.find({ type: 'Text', text: /Sohbet:|Sayaçlar/ })
    expect(sayac?.text).toMatch(/Sohbet: %\d+|Sayaçlar ilk mesajdan sonra/)
    await ui.unmount()
  }
})

test('Projelerim: kayıtları okur, silinmiş projeyi "bulunamadı" gösterir', async ($, on) => {
  const d = new Map([
    [`${EV}/.claude/token-yardimcisi/projeler.json`, JSON.stringify(kayitlar())],
    [`${A}/x`, ''],
    [`${B}/x`, ''],
  ])
  sahteFs(on, d)
  const saat = mock.clock(on)
  await $.session.start({ cwd: A, surface: 'desktop', isInteractive: true })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANEL, surface })
    await ui.press({ key: 'sekme-projeler' })
    expect((await ui.find({ type: 'Text', text: /Eski Proje — bulunamadı/ }))).toBeDefined()
    expect((await ui.find({ type: 'Text', text: /pyright-lsp \(eklenti\)/ }))).toBeDefined()
    // Silinmiş projede kaldır/geri al tuşu yok (klasörlere asla dokunmaz).
    expect(await ui.find({ key: 'geri-Eski Proje' })).toBeUndefined()
    expect(await ui.find({ key: 'geri-Proje B' })).toBeDefined()
    // A'daki eklentiyi kapatma planı SADECE A'nın kaydına yazılır.
    await ui.press({ key: 'kapat-Proje Çalışma A-0' })
    await saat.advance(10)
    await ui.unmount()
  }
  const k = JSON.parse(d.get(`${EV}/.claude/token-yardimcisi/projeler.json`)!) as ReturnType<typeof kayitlar>
  const planA = (k.projeler[A] as { bekleyenPlan: unknown[] }).bekleyenPlan
  const planB = (k.projeler[B] as { bekleyenPlan: unknown[] }).bekleyenPlan
  expect(planA.length).toBe(1)
  expect(planB.length).toBe(0)
})

test('sohbet ~150 bini geçince BİR KEZ uyarır, "Devir notu hazırla" tuşu çıkar', async ($, on) => {
  const d = new Map<string, string>()
  sahteFs(on, d, { window: 1000000, tokens: 160000, percent: 16 }, [])
  mock.clock(on)
  const tostlar: string[] = []
  on('ui.toast', (_, e) => {
    tostlar.push(String(e.text))
    return { value: undefined }
  })
  await $.session.start({ cwd: A, surface: 'desktop', isInteractive: true })
  const olcum: SessionMeasureInput = { context: { window: 1000000, tokens: 160000, percent: 16 }, rateLimits: [], changed: ['context'] }
  await $.session.measure(olcum)
  await $.session.measure(olcum)
  expect(tostlar.filter(t => t.includes('Sohbet büyüdü')).length).toBe(1)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ key: 'devir' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /bilinmiyor/ })).toBeUndefined()
  await ui.unmount()
})

test('küçük pencerede (%75) uyarır', async ($, on) => {
  const d = new Map<string, string>()
  sahteFs(on, d, { window: 100000, tokens: 76000, percent: 76 }, [])
  mock.clock(on)
  const tostlar: string[] = []
  on('ui.toast', (_, e) => {
    tostlar.push(String(e.text))
    return { value: undefined }
  })
  await $.session.start({ cwd: A, surface: 'desktop', isInteractive: true })
  await $.session.measure({ context: { window: 100000, tokens: 76000, percent: 76 }, rateLimits: [], changed: ['context'] })
  expect(tostlar.some(t => t.includes('Sohbet büyüdü'))).toBe(true)
})

test('kısa komutlar doğru işe gider', async ($, on) => {
  const d = new Map([[`${EV}/.claude/token-yardimcisi/projeler.json`, JSON.stringify(kayitlar())], [`${A}/x`, ''], [`${B}/x`, '']])
  sahteFs(on, d)
  const saat = mock.clock(on)
  const giden: string[] = []
  on('prompt.submit', (_, e) => {
    giden.push(String(e.text))
    return { text: String(e.text) } as never
  })
  await $.session.start({ cwd: A, surface: 'desktop', isInteractive: true })
  const bc = async (args: string) => String(((await $.command.run({ command: 'bc', args } as never)) as { text?: string }).text)
  expect(await bc('yardım')).toContain('/bc incele <ne>')
  expect(await bc('liste')).toContain('pyright-lsp')
  expect(await bc('sil yok-boyle')).toContain('/bc liste')
  expect(await bc('sil pyright-lsp')).toContain('tamamen kaldır')
  expect(await bc('iptal')).toContain('iptal edildi')
  expect(await bc('iptal 1')).toContain('Böyle bir öneri yok')
  expect(await bc('incele hafıza')).toContain('CLAUDE.md')
  expect(await bc('rapor')).toMatch(/Sohbet:|Sayaçlar/)
  expect(giden.length).toBe(0)
  await bc('incele giriş ekranı')
  await saat.advance(100)
  expect(giden[0]).toContain('better-claude:projem')
  expect(giden[0]).toContain('incele giriş ekranı')
})

test('limit yalnızca bu projeye başlatıcı yazar, ayarlara ve anahtara dokunmaz', async ($, on) => {
  const d = new Map([[`${EV}/.claude/token-yardimcisi/projeler.json`, JSON.stringify(kayitlar())], [`${A}/x`, ''], [`${B}/x`, '']])
  sahteFs(on, d)
  mock.clock(on)
  on('fs.remove', (_, e) => {
    d.delete(e.path)
    return { value: undefined } as never
  })
  on('session.messages', () => ({ value: [{ role: 'user', text: 'giriş ekranını düzelt' }] }) as never)
  on('session.redact', (_, e) => ({ value: (e as { text: string }).text }) as never)
  await $.session.start({ cwd: A, surface: 'desktop', isInteractive: true })
  const bc = async (args: string) => String(((await $.command.run({ command: 'bc', args } as never)) as { text?: string }).text)
  const yol = `${A}/.claude/yedek-claude.sh`
  const onceki = new Set(d.keys())
  const cevap = await bc('limit')
  expect(cevap).toContain('EVREN bu proje için hazır')
  expect(cevap).toContain('kaldığımız yerden devam et')
  expect(d.get(yol)).toContain('ANTHROPIC_BASE_URL="https://evren-llmapi.ssyz.org.tr"')
  const yeni = [...d.keys()].filter(k => !onceki.has(k))
  expect(yeni.every(k => k === yol || k.startsWith(`${EV}/.claude/token-yardimcisi/`))).toBe(true)
  expect(yeni.some(k => k.includes('/devir/') && d.get(k)!.includes('giriş ekranını düzelt'))).toBe(true)
  await bc('limit openrouter')
  expect(d.get(yol)).toContain('ANTHROPIC_BASE_URL="https://openrouter.ai/api"')
  expect(await bc('limit başka')).toContain('Kullanım')
  expect(await bc('limit kapat')).toContain('kaldırıldı')
  expect(d.has(yol)).toBe(false)
  expect(await bc('limit kapat')).toContain('kurulu değil')
})

test('Windows başlatıcısı yalnızca ASCII ve CRLF', () => {
  for (const s of Object.values(SAGLAYICILAR)) {
    const b = windowsBetigi(s)
    expect(/^[\x00-\x7f]*$/.test(b)).toBe(true)
    expect(/[^\r]\n/.test(b)).toBe(false)
  }
})
