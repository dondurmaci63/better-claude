// Geliştirme için sayılar: hangi /bc komutu kaç kez yazıldı, ne tür hata oldu.
// Komuttan sonra yazılan metin, dosya, yol ve ad hiçbir yerde tutulmaz.

export type Sayim = Record<string, number>

/** Bilinen komutlar; listede olmayan her şey yalnızca "diger" diye sayılır. */
const KOMUTLAR: [RegExp, string][] = [
  [/^$/, 'analiz'],
  [/^(yard[ıi]m|komutlar|help|\?)/, 'yardim'],
  [/^ba[şs]la/, 'basla'],
  [/^(yeniden )?analiz|^projemi/, 'analiz'],
  [/^(rapor (aç|ac)|(aç|ac) rapor)/, 'rapor-ac'],
  [/^(rapor kapat|kapat rapor)/, 'rapor-kapat'],
  [/^rapor/, 'rapor'],
  [/^((geri ?)?bildirim|yorum)/, 'bildirim'],
  [/^geri( ?al|$)/, 'geri-al'],
  [/^(onayla|evet|kur|uygula)/, 'onayla'],
  [/^iptal \d/, 'reddet'],
  [/^(iptal|vazge[çc])/, 'iptal'],
  [/^reddet/, 'reddet'],
  [/^plan/, 'plan'],
  [/^(proje|liste$)/, 'projelerim'],
  [/^(liste )?genel/, 'genel'],
  [/^ba[ğg]lay[ıi]c[ıi]/, 'baglayici'],
  [/^((aç|ac|kapat) )?hafif/, 'hafif'],
  [/^(kopyala|devir proje)/, 'kopyala'],
  [/^(kapat )?limi?t( |$)/, 'limit'],
  [/^(kapat )?kullan[ıi]lmayan/, 'kullanilmayan'],
  [/^kapat/, 'kapat'],
  [/^(aç|ac)( |$)/, 'ac'],
  [/^(kald[ıi]r|sil)( |$)/, 'kaldir'],
  [/^durum/, 'durum'],
  [/^devir/, 'devir'],
  [/^(incele )?(haf[ıi]za|claude\.?md)/, 'hafiza'],
  [/^g[üu]ncelle/, 'guncelle'],
  [/^(bul|ara)( |$)|github\.com\/|(^| )(bul|öner)$/, 'bul'],
  [/^ekip/, 'ekip'],
  [/^(incele|sadele[şs]tir|tasar[ıi]m|harita)/, 'incele'],
]

export function komutTuru(args: string): string {
  const m = args.toLocaleLowerCase('tr-TR').trim()
  return KOMUTLAR.find(([k]) => k.test(m))?.[1] ?? 'diger'
}

/** Proje sohbetinde gelen mesaj bir /bc komutu mu? Mesaj düz ya da <message> etiketi içinde gelebilir. */
export function mesajdakiKomut(metin: string): string | null {
  const x = /^\s*\/bc(?![\w-])([^\n<]*)/.exec(metin) ?? /<message trigger="true"[^>]*>\s*\/bc(?![\w-])([^\n<]*)/.exec(metin)
  return x ? komutTuru(x[1]!) : null
}

export function hataTuru(h: unknown): string {
  const m = String((h as { message?: unknown } | null)?.message ?? h)
  if (/fetch|http|network|ENOTFOUND|ETIMEDOUT|ulaşılamadı/i.test(m)) return 'ag'
  if (/ENOENT|EACCES|EPERM|EBUSY|ENOSPC|JSON|bozuk/i.test(m)) return 'dosya'
  if (/kurulamadı|claude|exit/i.test(m)) return 'kurulum'
  return 'diger'
}

export function arttir(s: Sayim, ad: string): void {
  s[ad] = (s[ad] ?? 0) + 1
}

export function topla(liste: (Sayim | undefined)[]): Sayim {
  const t: Sayim = {}
  for (const s of liste) for (const [k, n] of Object.entries(s ?? {})) if (/^[a-z-]{1,20}$/.test(k) && Number.isInteger(n) && n > 0) t[k] = (t[k] ?? 0) + n
  return t
}

/** "yardim 3, bul 1" */
export function sayimMetni(s: Sayim): string {
  return Object.entries(topla([s])).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ').slice(0, 500)
}
