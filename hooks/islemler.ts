// Tuşların ve komutların yaptığı işler. Hepsi yapay zekâ kullanmaz.
import type { EngineInterface } from 'claude-code'
import { bulutMu, birlestir, gunFarki, hataMetni, jsonOku, simdi, varMi, veriKlasoru, BozukDosya } from './ortak'
import { durumGuncelle, durumOku, genelGuncelle, kayitlariOku, kullanimOku, projeGuncelle, projeOku } from './kayit'
import type { Degisiklik, Kurulan, Oneri, PlanAdimi, ProjeKaydi } from './kayit'
import { projeyiTani, turAciklamasi } from './tani'
import { eksikIhtiyaclar, ihtiyactanOneriye, ara as katalogAra } from './katalog'
import { adresCoz, depoBilgisi, dosyalariKaldir, skillKur } from './github'
import { skillGuncellemeleri } from './guncelleme'
import {
  ayarGeriAl, claudeVar, eklentileriListele, geneldeAyarla, mcpKapat, projedeAyarla, sonGrup,
} from './ayar'

type $ = EngineInterface

const ELLE_KURULUM =
  '"claude" komutu bulunamadı. Uygulamada mesaj kutusunun yanındaki + > Add plugins menüsünü aç, eklentiyi seç ve kapsam olarak "local" (sadece bu proje) seçeneğini işaretle.'

export type AnalizSonucu = { metin: string; oneriler: Oneri[]; tekrar: boolean }

function kuruluAdlari(p: ProjeKaydi, eklentiler: string[]): string[] {
  return [...p.kurulanlar.map(k => k.eklentiKimligi ?? k.ad), ...eklentiler]
}

/** "Projemi analiz et": önce dosya adlarından tanı, değişmediyse tekrar analiz etme. */
export async function analizEt($: $, proje: string, zorla = false): Promise<AnalizSonucu> {
  const tani = await projeyiTani($, proje)
  const kayit = await projeOku($, proje)
  const satirlar: string[] = []
  const tur = turAciklamasi(tani)

  if (!zorla && kayit.imza === tani.imza && kayit.sonAnaliz) {
    satirlar.push(`📁 ${kayit.ad}: ${tur} (değişmemiş; ${kayit.sonAnaliz.slice(0, 10)} tarihli analiz kullanıldı).`)
    satirlar.push(...ekNotlar(tani.claudeMdSatir))
    return { metin: satirlar.join('\n'), oneriler: kayit.oneriler, tekrar: true }
  }

  const { liste } = await eklentileriListele($, proje)
  const projedeAcik = liste.filter(e => e.acik && (e.kapsam !== 'local' || e.proje === proje)).map(e => e.id)
  const ihtiyac = await eksikIhtiyaclar($, tani, kuruluAdlari(kayit, projedeAcik), kayit.reddedilen, false)
  let oneriler: Oneri[] = []
  const notlar: string[] = []
  if (ihtiyac.length > 0) {
    const r = await ihtiyactanOneriye($, ihtiyac, kayit.reddedilen)
    oneriler = r.oneriler
    notlar.push(...r.notlar)
  }
  // Arama yapılamadıysa sonucu "tamam" diye saklama; sonraki basışta yeniden dene.
  const aramaHatasi = notlar.some(n => /ulaşılamadı|alınamadı|yapamadım|yapılamadı|HTTP \d|fetch/i.test(n))
  await projeGuncelle($, proje, p => {
    p.turler = tani.turler
    p.imza = aramaHatasi ? '' : tani.imza
    p.sonAnaliz = simdi()
    p.oneriler = oneriler
    p.bekleyenPlan = planOlustur(oneriler)
    p.notlar = notlar
  })
  satirlar.push(`📁 ${kayit.ad}: ${tur}.`)
  if (aramaHatasi) satirlar.push('⚠️ Arama tamamlanamadı; internet gelince tuşa yeniden bas.')
  else if (oneriler.length === 0) satirlar.push('✅ Eksik bir ihtiyaç bulmadım; hiçbir şey kurulmayacak.')
  satirlar.push(...notlar.map(n => `ℹ️ ${n}`))
  satirlar.push(...ekNotlar(tani.claudeMdSatir))
  return { metin: satirlar.join('\n'), oneriler, tekrar: false }
}

function ekNotlar(claudeMdSatir: number): string[] {
  return claudeMdSatir > 200 ? [`📝 CLAUDE.md ${claudeMdSatir} satır (200'ü geçiyor). Kısaltmak her sohbette token kazandırır.`] : []
}

export function planOlustur(oneriler: Oneri[]): PlanAdimi[] {
  // Aynı adlı iki öneriden sadece ilki (aynı adda iki skill çakışır).
  return oneriler.filter((o, i) => !o.tehlikeli && oneriler.findIndex(x => x.ad === o.ad) === i).map(o => ({ islem: 'kur' as const, oneriId: o.id, aciklama: `${o.ad} kur (${o.tur}, sadece bu projeye)` }))
}

export function oneriMetni(o: Oneri, i: number): string {
  const s = [
    `${i + 1}. ${o.ad} (${o.tur === 'skill' ? 'skill' : 'eklenti'})${o.tehlikeli ? ' — ⚠️ ÖNERMİYORUM' : ''}`,
    `   Ne işe yarar: ${o.neIse}`,
    `   Neden: ${o.gerekce}`,
    `   Kaynak: ${o.kaynak}`,
    `   Lisans: ${o.lisans} · Son güncelleme: ${o.guncelleme}`,
    `   Sabit token maliyeti: ${o.token}`,
  ]
  for (const u of o.uyarilar) s.push(`   ${u}`)
  return s.join('\n')
}

export function planMetni(plan: PlanAdimi[]): string {
  if (plan.length === 0) return 'Bekleyen değişiklik yok.'
  return ['Yapılacak değişiklikler (tek onayla hepsi):', ...plan.map((a, i) => `  ${i + 1}) ${a.aciklama}`)].join('\n')
}

/** Kullanıcının isteğiyle arama yapar ve sonucu bekleyen plan olarak kaydeder. */
export async function istekleAra($: $, proje: string, istek: string, githubUrl?: string): Promise<{ metin: string; oneriler: Oneri[] }> {
  const kayit = await projeOku($, proje)
  const { oneriler, notlar } = await katalogAra($, istek, kayit.reddedilen, 3, githubUrl)
  const guvenli = oneriler.filter(o => !o.tehlikeli)
  await projeGuncelle($, proje, p => {
    p.oneriler = oneriler
    p.bekleyenPlan = planOlustur(guvenli)
  })
  const metin = [
    oneriler.length ? oneriler.map(oneriMetni).join('\n\n') : '',
    notlar.map(n => `ℹ️ ${n}`).join('\n'),
    guvenli.length ? '\n' + planMetni(planOlustur(guvenli)) + '\nOnay için: "Onayla ve kur" tuşu ya da /bc onayla' : '',
  ]
    .filter(Boolean)
    .join('\n')
  return { metin: metin || 'Uygun bir şey bulamadım.', oneriler }
}

type Yapilan =
  | { tur: 'ayar'; d: Extract<Degisiklik, { tur: 'ayar' }> }
  | { tur: 'eklenti'; id: string }
  | { tur: 'skill'; k: Kurulan }

/**
 * Bekleyen planı uygular. Plan alınırken boşaltılır, böylece iki kez basınca
 * iki kez kurulmaz. Bir adım başarısız olursa yapılanların hepsi geri alınır.
 */
export async function planiUygula($: $, proje: string): Promise<string> {
  const { plan, oneriler } = await projeGuncelle($, proje, p => {
    const alinan = { plan: p.bekleyenPlan, oneriler: p.oneriler }
    p.bekleyenPlan = []
    return alinan
  })
  if (plan.length === 0) return 'Bekleyen değişiklik yok (zaten uygulanmış olabilir).'
  const grup = `g${Date.now()}`
  const yapilan: Yapilan[] = []
  const rapor: string[] = []
  const claude = await claudeVar($)
  try {
    for (const adim of plan) {
      if (adim.islem === 'kur') {
        const o = oneriler.find(x => x.id === adim.oneriId)
        if (!o || o.tehlikeli) continue
        const once = await projeOku($, proje)
        if (once.kurulanlar.some(k => k.id === o.id)) {
          rapor.push(`• ${o.ad} zaten kurulu, atladım.`)
          continue
        }
        if (o.kurulum.yol === 'github-skill') {
          const { klasor, dosyalar } = await skillKur($, proje, o)
          const bilgi = await depoBilgisi($, adresCoz(o.kurulum.depo)!)
          const k: Kurulan = { id: o.id, ad: o.ad, tur: 'skill', kaynak: o.kaynak, surum: `${o.kurulum.ref} (${bilgi.guncelleme})`, tarih: simdi(), klasor, dosyalar }
          yapilan.push({ tur: 'skill', k })
          await projeGuncelle($, proje, p => {
            p.kurulanlar.push(k)
            p.degisiklikler.push({ tur: 'skill-kur', grup, zaman: simdi(), kurulanId: k.id, proje })
          })
          rapor.push(`• ${o.ad} skill'i kuruldu: ${klasor} (${dosyalar.length} dosya)`)
        } else {
          if (!claude) {
            rapor.push(`• ${o.ad}: ${ELLE_KURULUM}`)
            continue
          }
          const argv =
            o.kurulum.yol === 'resmi'
              ? ['claude', 'plugin', 'install', o.kurulum.eklenti, '--scope', 'local', '--json']
              : ['claude', 'plugin', 'install', o.kurulum.eklenti, '--marketplace', o.kurulum.depo, '--scope', 'local', '--json']
          const r = await $.process.run(argv, { cwd: proje, timeoutMs: 180_000 })
          if (r.exitCode !== 0) throw new Error(`${o.ad} kurulamadı: ${(r.stdout + r.stderr).trim().slice(-200)}`)
          let kimlik = o.kurulum.yol === 'resmi' ? o.kurulum.eklenti : o.kurulum.eklenti
          try {
            kimlik = (JSON.parse(r.stdout.trim().split('\n').pop() ?? '{}') as { pluginId?: string }).pluginId ?? kimlik
          } catch {
            /* düz metin */
          }
          yapilan.push({ tur: 'eklenti', id: kimlik })
          const k: Kurulan = { id: o.id, ad: o.ad, tur: 'eklenti', kaynak: o.kaynak, surum: 'son', tarih: simdi(), eklentiKimligi: kimlik }
          await projeGuncelle($, proje, p => {
            p.kurulanlar.push(k)
            p.degisiklikler.push({ tur: 'eklenti-kur', grup, zaman: simdi(), eklenti: kimlik, proje })
          })
          rapor.push(`• ${o.ad} eklentisi sadece bu projeye kuruldu (${kimlik}).`)
        }
      } else if (adim.islem === 'kapat' || adim.islem === 'ac') {
        const acik = adim.islem === 'ac'
        const ds =
          adim.kapsam === 'genel'
            ? await geneldeAyarla($, adim.eklenti, acik, grup, adim.acikKalacakProje)
            : [await projedeAyarla($, proje, adim.eklenti, acik, grup)].filter((d): d is Degisiklik => d !== null)
        for (const d of ds) if (d.tur === 'ayar') yapilan.push({ tur: 'ayar', d })
        rapor.push(`• ${adim.aciklama}: tamam.`)
      } else if (adim.islem === 'mcp-kapat') {
        const d = await mcpKapat($, proje, adim.sunucu, grup)
        if (d && d.tur === 'ayar') yapilan.push({ tur: 'ayar', d })
        rapor.push(`• ${adim.aciklama}: tamam.`)
      } else if (adim.islem === 'skill-kaldir') {
        rapor.push(await skillKaldir($, proje, adim.kurulanId))
      } else if (adim.islem === 'kaldir') {
        if (!claude) {
          rapor.push(`• ${adim.eklenti}: "claude" komutu yok; tamamen silmek yerine kapatabilirim.`)
          continue
        }
        const r = await $.process.run(['claude', 'plugin', 'uninstall', adim.eklenti, '--scope', 'local', '--json'], { cwd: proje, timeoutMs: 120_000 })
        if (r.exitCode === 0) await projeGuncelle($, proje, p => void (p.kurulanlar = p.kurulanlar.filter(k => (k.eklentiKimligi ?? k.ad) !== adim.eklenti)))
        rapor.push(r.exitCode === 0 ? `• ${adim.eklenti} bu projeden kaldırıldı.` : `• ${adim.eklenti} kaldırılamadı: ${r.stderr.slice(-160)}`)
      }
    }
  } catch (h) {
    const geri = await yapilanlariGeriAl($, proje, yapilan)
    const neden = h instanceof BozukDosya ? h.message : hataMetni(h)
    return `❌ İşlem yarıda kaldı; yapılanları geri aldım (${geri}). Neden: ${neden}`
  }
  if (yapilan.some(y => y.tur !== 'ayar')) rapor.push('🔄 Değişikliklerin çalışması için yeni bir sohbet aç (bu sohbeti yeniden yüklemiyorum).')
  else if (yapilan.length) rapor.push('🔄 Değişiklik yeni sohbetlerde geçerli olur.')
  if (yapilan.length && (await bulutMu($))) {
    rapor.push('☁️ Bulut oturumundasın: commit edilmeyen değişiklikler sonraki bulut oturumuna taşınmaz. Skill\'in kalması için .claude/skills klasörünü commit ettir; eklenti kurma ve kapatma ayarları yalnızca bu oturumda geçerlidir.')
  }
  return rapor.join('\n') || 'Yapılacak bir şey kalmadı.'
}

async function yapilanlariGeriAl($: $, proje: string, yapilan: Yapilan[]): Promise<string> {
  let n = 0
  for (const y of [...yapilan].reverse()) {
    try {
      if (y.tur === 'ayar') await ayarGeriAl($, y.d)
      else if (y.tur === 'eklenti') await $.process.run(['claude', 'plugin', 'uninstall', y.id, '--scope', 'local'], { cwd: proje, timeoutMs: 120_000 })
      else if (y.k.klasor && y.k.dosyalar) await dosyalariKaldir($, y.k.klasor, y.k.dosyalar)
      n++
    } catch {
      /* elden gelen yapıldı */
    }
  }
  await projeGuncelle($, proje, p => {
    const ids = new Set(yapilan.filter(y => y.tur === 'skill').map(y => (y as { k: Kurulan }).k.id))
    const eks = new Set(yapilan.filter(y => y.tur === 'eklenti').map(y => (y as { id: string }).id))
    p.kurulanlar = p.kurulanlar.filter(k => !ids.has(k.id) && !eks.has(k.eklentiKimligi ?? ''))
  })
  return `${n} adım`
}

export async function skillKaldir($: $, proje: string, kurulanId: string): Promise<string> {
  const p = await projeOku($, proje)
  const k = p.kurulanlar.find(x => x.id === kurulanId || x.ad === kurulanId)
  if (!k || k.tur !== 'skill' || !k.klasor || !k.dosyalar) return 'Bu projede böyle bir skill kaydı yok.'
  const { silinen, korunan } = await dosyalariKaldir($, k.klasor, k.dosyalar)
  await projeGuncelle($, proje, x => {
    x.kurulanlar = x.kurulanlar.filter(y => y.id !== k.id)
  })
  return korunan.length
    ? `• ${k.ad} kaldırıldı (${silinen} dosya). Sonradan değiştirdiğin ${korunan.length} dosyaya dokunmadım: ${korunan.join(', ')}`
    : `• ${k.ad} temizce kaldırıldı (${silinen} dosya).`
}

/** Son değişiklik grubunu geri alır (sadece bu eklentinin yaptıkları). */
export async function geriAl($: $, proje: string): Promise<string> {
  const son = await sonGrup($, proje)
  if (!son) return 'Geri alınacak bir değişiklik yok.'
  const k = await kayitlariOku($)
  // Aynı grup birden çok projede ve genelde olabilir (genel kapat + bir projede açık bırak).
  const hepsi = [
    ...Object.values(k.projeler).flatMap(p => p.degisiklikler.filter(d => d.grup === son.grup)),
    ...k.genel.degisiklikler.filter(d => d.grup === son.grup),
  ].sort((a, b) => (a.zaman < b.zaman ? 1 : -1))
  const rapor: string[] = []
  for (const d of hepsi) {
    try {
      if (d.tur === 'ayar') {
        const r = await ayarGeriAl($, d)
        rapor.push(r === 'geri' ? `• ${d.anahtar.join('.')} eski hâline döndü.` : `• ${d.anahtar.join('.')} sonradan değiştirilmiş; dokunmadım.`)
      } else if (d.tur === 'skill-kur') {
        rapor.push(await skillKaldir($, d.proje, d.kurulanId))
      } else if (d.tur === 'eklenti-kur') {
        const r = await $.process.run(['claude', 'plugin', 'uninstall', d.eklenti, '--scope', 'local', '--json'], { cwd: d.proje, timeoutMs: 120_000 })
        rapor.push(r.exitCode === 0 ? `• ${d.eklenti} kaldırıldı.` : `• ${d.eklenti} kaldırılamadı.`)
        await projeGuncelle($, d.proje, p => {
          p.kurulanlar = p.kurulanlar.filter(x => x.eklentiKimligi !== d.eklenti)
        })
      }
    } catch (h) {
      rapor.push(`• Geri alınamadı: ${hataMetni(h)}`)
    }
  }
  await genelGuncelle($, hepsiK => {
    for (const p of Object.values(hepsiK.projeler)) p.degisiklikler = p.degisiklikler.filter(d => d.grup !== son.grup)
    hepsiK.genel.degisiklikler = hepsiK.genel.degisiklikler.filter(d => d.grup !== son.grup)
  })
  return rapor.join('\n') || 'Geri alındı.'
}

/** "Projelerim": sadece kayıtları okur, proje taramaz, token harcamaz. */
export async function projelerim($: $): Promise<{ proje: string; ad: string; durum: 'var' | 'bulunamadi'; kayit: ProjeKaydi }[]> {
  const k = await kayitlariOku($)
  const sonuc = []
  for (const [yol, kayit] of Object.entries(k.projeler)) {
    sonuc.push({ proje: yol, ad: kayit.ad, durum: (await varMi($, yol)) ? ('var' as const) : ('bulunamadi' as const), kayit })
  }
  return sonuc.sort((a, b) => b.kayit.sonAnaliz.localeCompare(a.kayit.sonAnaliz) || a.ad.localeCompare(b.ad, 'tr'))
}

export async function projelerimMetni($: $): Promise<string> {
  const l = await projelerim($)
  if (l.length === 0) return 'Henüz kayıtlı proje yok. Bir projede "Projemi analiz et" tuşuna bas.'
  return l
    .map(x => {
      const ek = x.kayit.kurulanlar.map(k => `${k.ad} (${k.tur})`).join(', ') || 'yok'
      const on = x.kayit.oneriler.length ? `${x.kayit.oneriler.length} öneri` : 'öneri yok'
      return `• ${x.ad}${x.durum === 'bulunamadi' ? ' — ⚠️ bulunamadı' : ''}\n  ${x.proje}\n  Kurulu: ${ek} · Son analiz: ${x.kayit.sonAnaliz.slice(0, 10) || '-'} · ${on}`
    })
    .join('\n')
}

/** Kullanılmayan eklenti/MCP sunucularını bulur (14 gün). */
export async function kullanilmayanlar($: $, proje: string, sunucular: { name: string; scope: string; state: string }[]): Promise<{ eklentiler: string[]; mcp: string[]; olcumGunu: number }> {
  const k = await kullanimOku($)
  const son = k.sonKullanim[proje] ?? {}
  const olcumGunu = Math.floor(gunFarki(k.baslangic[proje]))
  const p = await projeOku($, proje)
  const eklentiler: string[] = []
  for (const kur of p.kurulanlar) {
    const anahtar = kur.eklentiKimligi?.split('@')[0] ?? kur.ad
    if (gunFarki(kur.tarih) >= 14 && gunFarki(son[anahtar]) >= 14) eklentiler.push(kur.eklentiKimligi ?? kur.ad)
  }
  // Yavaşlatan eklenti: kurulumdan önce/sonra mesaj başı süre (tahmini).
  const gunler = k.gunler[proje] ?? {}
  const sure = (f: (g: string) => boolean) => {
    const sec = Object.entries(gunler).filter(([g]) => f(g))
    const tur = sec.reduce((a, [, v]) => a + v.tur, 0)
    return tur >= 10 ? sec.reduce((a, [, v]) => a + v.saniye, 0) / tur : null
  }
  for (const kur of p.kurulanlar) {
    const id = kur.eklentiKimligi ?? kur.ad
    if (eklentiler.includes(id) || gunFarki(kur.tarih) < 14) continue
    const t = kur.tarih.slice(0, 10)
    const once = sure(g => g < t)
    const sonra = sure(g => g >= t)
    if (once && sonra && sonra > once * 1.3) eklentiler.push(id)
  }
  const mcp = olcumGunu >= 7 ? sunucular.filter(s => s.state !== 'disabled' && gunFarki(son[`mcp:${s.name}`]) >= 14).map(s => s.name) : []
  return { eklentiler, mcp, olcumGunu: Number.isFinite(olcumGunu) ? olcumGunu : 0 }
}

/** Öncesi/sonrası tasarruf (kullanım verisiyle, tahmini). */
/** Kurulum öncesi/sonrası mesaj başına token (tahmini). yuzde: azalma; artış eksi çıkar. */
export async function tasarrufOlc($: $, proje: string): Promise<{ tur: number; genelOrtalama?: number; ortalama?: number; once?: number; sonra?: number; yuzde?: number; kurulumVar: boolean }> {
  const gunler = Object.entries((await kullanimOku($)).gunler[proje] ?? {})
  const ilkKurulum = (await projeOku($, proje)).kurulanlar.map(x => x.tarih.slice(0, 10)).sort()[0]
  const ort = (f: (g: string) => boolean): number | undefined => {
    const sec = gunler.filter(([g]) => f(g))
    const tur = sec.reduce((s, [, v]) => s + v.tur, 0)
    return tur ? Math.round(sec.reduce((s, [, v]) => s + v.token, 0) / tur) : undefined
  }
  const tur = gunler.reduce((s, [, v]) => s + v.tur, 0)
  if (!ilkKurulum) return { tur, genelOrtalama: ort(() => true), ortalama: ort(() => true), kurulumVar: false }
  const once = ort(g => g < ilkKurulum)
  const sonra = ort(g => g >= ilkKurulum)
  return { tur, genelOrtalama: ort(() => true), once, sonra, yuzde: once && sonra !== undefined ? Math.round(((once - sonra) / once) * 100) : undefined, kurulumVar: true }
}

export async function tasarrufMetni($: $, proje: string): Promise<string> {
  const o = await tasarrufOlc($, proje)
  if (!o.kurulumVar) {
    return o.ortalama === undefined ? 'Tasarruf: henüz ölçüm yok.' : `Ortalama mesaj başına ≈${o.ortalama.toLocaleString('tr-TR')} token (tahmini; kıyas için önce/sonra verisi bekleniyor).`
  }
  if (o.yuzde === undefined) return 'Tasarruf: öncesi/sonrası kıyası için yeterli veri yok (tahmini).'
  return `Tasarruf (tahmini): mesaj başına ${o.once!.toLocaleString('tr-TR')} → ${o.sonra!.toLocaleString('tr-TR')} token (${o.yuzde >= 0 ? '%' + o.yuzde + ' azaldı' : '%' + -o.yuzde + ' arttı'}).`
}

/** Aylık kontrol: sadece tuşa basınca; dış güncellemeyi kurmaz, sadece haber verir. */
export async function aylikKontrol($: $, proje: string): Promise<string[]> {
  const d = await durumOku($)
  if (gunFarki(d.sonAylikKontrol) < 30) return []
  const satir: string[] = []
  const p = await projeOku($, proje)
  satir.push(...(await skillGuncellemeleri($, proje)))
  const eskiler = p.kurulanlar.filter(x => gunFarki(x.tarih) >= 14).length
  if (eskiler) satir.push(`🗓️ Aylık kontrol: ${eskiler} eklenti/skill 2 haftadan eski. Fayda göstermeyenleri görmek için "Kullanmadıklarımı göster" tuşuna bas.`)
  await durumGuncelle($, x => void (x.sonAylikKontrol = simdi()))
  return satir
}

/** Devir notlarını 30 gün sonra siler. */
export async function eskiDevirNotlariniSil($: $): Promise<void> {
  const klasor = birlestir(await veriKlasoru($), 'devir')
  try {
    for (const e of await $.fs.list(klasor)) {
      if (e.kind === 'file' && Date.now() - e.mtimeMs > 30 * 86_400_000) await $.fs.remove(birlestir(klasor, e.name))
    }
  } catch {
    /* klasör yok */
  }
}

export async function ayarlarBozukMu($: $, yol: string): Promise<boolean> {
  return (await jsonOku($, yol)).durum === 'bozuk'
}
