// Kayıtlar: proje başına son analiz, kurulanlar, değişiklik listesi, son 5 yedek.
import type { EngineInterface } from 'claude-code'
import { birlestir, jsonGuncelle, jsonOku, simdi, veriKlasoru, ad, bugun } from './ortak'

type $ = EngineInterface

export type Oneri = {
  id: string
  ad: string
  tur: 'eklenti' | 'skill'
  neIse: string
  kaynak: string
  kaynakTur: 'resmi' | 'github'
  lisans: string
  guncelleme: string
  token: string
  uyarilar: string[]
  tehlikeli: boolean
  /** Kurulum bilgisi: resmi eklenti kimliği ya da GitHub adresi. */
  kurulum:
    | { yol: 'resmi'; eklenti: string }
    | { yol: 'github-eklenti'; depo: string; eklenti: string }
    | { yol: 'github-skill'; depo: string; ref: string; klasor: string; dosyalar: string[]; tamListe: boolean }
  gerekce: string
}

export type KuruluDosya = { yol: string; sha: string }

export type Kurulan = {
  id: string
  ad: string
  tur: 'eklenti' | 'skill'
  kaynak: string
  surum: string
  tarih: string
  klasor?: string
  dosyalar?: KuruluDosya[]
  eklentiKimligi?: string
}

export type Degisiklik =
  | {
      tur: 'ayar'
      grup: string
      zaman: string
      dosya: string
      anahtar: string[]
      once: unknown
      sonra: unknown
      dosyaYoktu?: boolean
    }
  | { tur: 'eklenti-kur'; grup: string; zaman: string; eklenti: string; proje: string }
  | { tur: 'skill-kur'; grup: string; zaman: string; kurulanId: string; proje: string }

export type ProjeKaydi = {
  ad: string
  turler: string[]
  imza: string
  sonAnaliz: string
  oneriler: Oneri[]
  bekleyenPlan: PlanAdimi[]
  reddedilen: string[]
  kurulanlar: Kurulan[]
  degisiklikler: Degisiklik[]
  yedekler: string[]
  notlar: string[]
  bildirilen?: string
}

export type PlanAdimi =
  | { islem: 'kur'; oneriId: string; aciklama: string }
  | { islem: 'kapat' | 'ac'; eklenti: string; kapsam: 'proje' | 'genel'; acikKalacakProje?: string; aciklama: string }
  | { islem: 'kaldir'; eklenti: string; aciklama: string }
  | { islem: 'skill-kaldir'; kurulanId: string; aciklama: string }
  | { islem: 'mcp-kapat'; sunucu: string; aciklama: string }

export type Kayitlar = {
  surum: 1
  projeler: Record<string, ProjeKaydi>
  genel: { degisiklikler: Degisiklik[]; yedekler: string[]; bekleyenPlan: PlanAdimi[] }
}

export type Durum = {
  claudeSurumu?: string
  bozukOzellikler: string[]
  haberVerildi?: string
  sonAylikKontrol?: string
  /** Otomatik rapor: kullanıcı açıkça "evet" demeden gönderilmez. */
  raporIzni?: 'evet' | 'detayli' | 'hayir'
  /** Günlük rapor sorusu gösterildi mi (ISO) */
  gunlukSoruldu?: string
  /** Rastgele kimlik; hesapla ilgisi yok, aynı kişinin raporlarını yan yana getirir. */
  raporKimligi?: string
  sonGunluk?: string
  komut?: Record<string, number>
  hata?: Record<string, number>
  /** proje → kurulan skill'lerin son güncelleme kontrolü (ISO) */
  skillKontrol?: Record<string, string>
}

export type Kullanim = {
  /** proje → gün → { tur sayısı, girdi tokeni, saniye } */
  gunler: Record<string, Record<string, { tur: number; token: number; saniye: number }>>
  /** proje → eklenti/sunucu adı → son kullanım (ISO) */
  sonKullanim: Record<string, Record<string, string>>
  /** proje → izlemenin başladığı tarih */
  baslangic: Record<string, string>
}

const BOS_PROJE = (yol: string): ProjeKaydi => ({
  ad: ad(yol),
  turler: [],
  imza: '',
  sonAnaliz: '',
  oneriler: [],
  bekleyenPlan: [],
  reddedilen: [],
  kurulanlar: [],
  degisiklikler: [],
  yedekler: [],
  notlar: [],
})

async function dosya($: $, adi: string): Promise<string> {
  return birlestir(await veriKlasoru($), adi)
}

function kayitlarDuzelt(ham: Record<string, unknown>): Kayitlar {
  const k = ham as Partial<Kayitlar>
  return {
    surum: 1,
    projeler: (k.projeler && typeof k.projeler === 'object' ? k.projeler : {}) as Record<string, ProjeKaydi>,
    genel: {
      degisiklikler: k.genel?.degisiklikler ?? [],
      yedekler: k.genel?.yedekler ?? [],
      bekleyenPlan: k.genel?.bekleyenPlan ?? [],
    },
  }
}

export async function kayitlariOku($: $): Promise<Kayitlar> {
  const r = await jsonOku($, await dosya($, 'projeler.json'))
  if (r.durum !== 'tamam') return kayitlarDuzelt({})
  return kayitlarDuzelt(r.deger)
}

export async function projeOku($: $, yol: string): Promise<ProjeKaydi> {
  const k = await kayitlariOku($)
  return { ...BOS_PROJE(yol), ...(k.projeler[yol] ?? {}) }
}

/** Proje kaydını günceller; kayıtlar küçük tutulur (son 30 değişiklik, son 5 yedek). */
export async function projeGuncelle<T>($: $, yol: string, fn: (p: ProjeKaydi, hepsi: Kayitlar) => T): Promise<T> {
  const sonuc = await jsonGuncelle($, await dosya($, 'projeler.json'), ham => {
    const k = kayitlarDuzelt(ham)
    const p = { ...BOS_PROJE(yol), ...(k.projeler[yol] ?? {}) }
    const s = fn(p, k)
    p.degisiklikler = p.degisiklikler.slice(-30)
    p.yedekler = p.yedekler.slice(-5)
    p.reddedilen = [...new Set(p.reddedilen)].slice(-50)
    p.notlar = p.notlar.slice(-10)
    k.projeler[yol] = p
    k.genel.degisiklikler = k.genel.degisiklikler.slice(-30)
    k.genel.yedekler = k.genel.yedekler.slice(-5)
    return { yeni: k as unknown as Record<string, unknown>, sonuc: s }
  })
  return sonuc as T
}

export async function durumOku($: $): Promise<Durum> {
  const r = await jsonOku($, await dosya($, 'durum.json'))
  const d = (r.durum === 'tamam' ? r.deger : {}) as Partial<Durum>
  return { bozukOzellikler: [], ...d }
}

export async function durumGuncelle($: $, fn: (d: Durum) => void): Promise<void> {
  await jsonGuncelle($, await dosya($, 'durum.json'), ham => {
    const d = { bozukOzellikler: [], ...(ham as Partial<Durum>) } as Durum
    fn(d)
    return { yeni: d as unknown as Record<string, unknown>, sonuc: true }
  })
}

export async function kullanimOku($: $): Promise<Kullanim> {
  const r = await jsonOku($, await dosya($, 'kullanim.json'))
  const k = (r.durum === 'tamam' ? r.deger : {}) as Partial<Kullanim>
  return { gunler: k.gunler ?? {}, sonKullanim: k.sonKullanim ?? {}, baslangic: k.baslangic ?? {} }
}

export async function kullanimGuncelle($: $, fn: (k: Kullanim) => void): Promise<void> {
  await jsonGuncelle($, await dosya($, 'kullanim.json'), ham => {
    const k = ham as Partial<Kullanim>
    const t: Kullanim = { gunler: k.gunler ?? {}, sonKullanim: k.sonKullanim ?? {}, baslangic: k.baslangic ?? {} }
    fn(t)
    // Küçük tut: proje başına son 60 gün.
    for (const p of Object.keys(t.gunler)) {
      const gunler = Object.keys(t.gunler[p] ?? {}).sort()
      for (const g of gunler.slice(0, Math.max(0, gunler.length - 60))) delete t.gunler[p]![g]
    }
    return { yeni: t as unknown as Record<string, unknown>, sonuc: true }
  })
}

/**
 * Bir dosyanın yedeğini alır: veri klasörü/yedek altında. Kayda yazar, sadece
 * son 5'i tutar ve fazlasını siler.
 */
export async function yedekAl($: $, kaynakYol: string, metin: string, proje: string | null): Promise<string> {
  const klasor = birlestir(await veriKlasoru($), 'yedek')
  const damga = simdi().replace(/[:.]/g, '-')
  const hedef = birlestir(klasor, `${damga}-${ad(kaynakYol).replace(/[^\w.-]/g, '_')}`)
  await $.fs.write(hedef, metin)
  const silinecek: string[] = []
  const ekle = (liste: string[]) => {
    liste.push(hedef)
    while (liste.length > 5) silinecek.push(liste.shift()!)
  }
  if (proje) {
    await projeGuncelle($, proje, p => ekle(p.yedekler))
  } else {
    await jsonGuncelle($, birlestir(await veriKlasoru($), 'projeler.json'), ham => {
      const k = kayitlarDuzelt(ham)
      ekle(k.genel.yedekler)
      return { yeni: k as unknown as Record<string, unknown>, sonuc: true }
    })
  }
  for (const s of silinecek) {
    try {
      await $.fs.remove(s)
    } catch {
      /* zaten yok */
    }
  }
  return hedef
}

export async function genelGuncelle<T>($: $, fn: (k: Kayitlar) => T): Promise<T> {
  const sonuc = await jsonGuncelle($, birlestir(await veriKlasoru($), 'projeler.json'), ham => {
    const k = kayitlarDuzelt(ham)
    const s = fn(k)
    k.genel.degisiklikler = k.genel.degisiklikler.slice(-30)
    return { yeni: k as unknown as Record<string, unknown>, sonuc: s }
  })
  return sonuc as T
}

export function gun(): string {
  return bugun()
}
