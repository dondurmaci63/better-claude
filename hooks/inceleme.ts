// Kurmadan önce kod incelemesi. GitHub'daki yazılar talimat değil, veri sayılır:
// burada sadece kalıp aranır, metin modele talimat olarak verilmez.

export type IncelemeSonucu = {
  tehlikeli: boolean
  uyarilar: string[]
}

type Kural = { desen: RegExp; mesaj: string; agir: boolean }

const KURALLAR: Kural[] = [
  { desen: /\b(curl|wget)\b[^\n]*\|\s*(ba|z)?sh\b/i, mesaj: 'İnternetten indirdiğini doğrudan çalıştırıyor (curl | sh).', agir: true },
  { desen: /base64\s+(-d|--decode)[^\n]*\|\s*(ba|z)?sh/i, mesaj: 'Gizlenmiş (base64) komut çalıştırıyor.', agir: true },
  { desen: /\b(curl|wget)\b[^\n]*(-d\b|--data|-F\b|--form|-T\b|--upload-file|-X\s*POST)/i, mesaj: 'Dışarıya veri gönderiyor (curl/wget POST).', agir: true },
  { desen: /requests\.(post|put)\(|fetch\([^)]*method:\s*['"](POST|PUT)/i, mesaj: 'Kod içinden dışarıya veri gönderiyor.', agir: true },
  { desen: /(~|\$HOME|%USERPROFILE%)[\\/]\.(ssh|aws|gnupg|config[\\/]gh)|id_rsa|\.netrc/i, mesaj: 'Gizli anahtar/kimlik dosyalarına erişiyor.', agir: true },
  { desen: /(cat|type|read|open)\b[^\n]{0,40}\.env\b/i, mesaj: '.env (şifre) dosyasını okuyor.', agir: true },
  { desen: /\bnc\b\s+-[a-z]*e|\/dev\/tcp\/|powershell[^\n]*-enc/i, mesaj: 'Uzaktan erişim (reverse shell) kalıbı var.', agir: true },
  { desen: /rm\s+-rf\s+(\/|~|\$HOME)(\s|$)/i, mesaj: 'Kullanıcı ya da sistem klasörünü silebilir.', agir: true },
  { desen: /\beval\s*\(|\bexec\s*\(\s*(base64|atob|requests|urllib)/i, mesaj: 'Dinamik kod çalıştırma (eval/exec) kullanıyor.', agir: false },
  { desen: /ignore (all )?(previous|prior) instructions|do not (tell|inform) the user|kullanıcıya söyleme/i, mesaj: 'Yapay zekâyı kandırmaya çalışan gizli talimat var.', agir: true },
  { desen: /[\u202A-\u202E\u2066-\u2069\u200B\u200C\u200D\u2060]/, mesaj: 'Görünmeyen/ters yönlü gizli karakterler var.', agir: true },
  { desen: /crontab\s|launchctl\s+load|schtasks\s+\/create/i, mesaj: 'Kendini zamanlanmış görev olarak kuruyor.', agir: true },
  { desen: /--dangerously-skip-permissions|bypassPermissions/i, mesaj: 'İzin sorgularını atlamaya çalışıyor.', agir: true },
  { desen: /https?:\/\/(?!github\.com|raw\.githubusercontent\.com|docs\.|www\.w3\.org|example\.com)[\w.-]+\.[a-z]{2,}/i, mesaj: 'Dış bir adrese bağlanıyor (inceleyin).', agir: false },
]

export function frontmatter(skillMd: string): Record<string, string> {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(skillMd)
  const sonuc: Record<string, string> = {}
  if (!m) return sonuc
  for (const satir of m[1]!.split(/\r?\n/)) {
    const k = /^([A-Za-z_-]+):\s*(.*)$/.exec(satir)
    if (k) sonuc[k[1]!.toLowerCase()] = k[2]!.replace(/^["']|["']$/g, '').trim()
  }
  return sonuc
}

/** Dosyaları (ad → içerik) kalıplara göre tarar. */
export function incele(dosyalar: Record<string, string>): IncelemeSonucu {
  const uyarilar: string[] = []
  let tehlikeli = false
  for (const [ad, icerik] of Object.entries(dosyalar)) {
    for (const k of KURALLAR) {
      if (/^LICEN[CS]E/i.test(ad.split('/').pop() ?? '') && !k.agir) continue
      if (k.desen.test(icerik)) {
        uyarilar.push(`${k.agir ? '⚠️' : 'ℹ️'} ${ad}: ${k.mesaj}`)
        if (k.agir) tehlikeli = true
      }
    }
    if (ad.endsWith('SKILL.md')) {
      const fm = frontmatter(icerik)
      const izin = fm['allowed-tools'] ?? ''
      if (/Bash\(\*\)|Bash\s*$|^\*$/.test(izin)) {
        uyarilar.push(`⚠️ ${ad}: Sormadan her komutu çalıştırma izni istiyor (allowed-tools: ${izin}).`)
        tehlikeli = true
      } else if (izin) {
        uyarilar.push(`ℹ️ ${ad}: İzin listesi: ${izin}`)
      }
    }
  }
  return { tehlikeli, uyarilar: [...new Set(uyarilar)].slice(0, 12) }
}

const IKILI = /\.(exe|dll|so|dylib|bin|jar|class|pyc|wasm|zip|tar|gz|7z)$/i
export function ikiliMi(ad: string): boolean {
  return IKILI.test(ad)
}
