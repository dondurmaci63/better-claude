#!/usr/bin/env python3
"""Kod haritası: dosyalar, içlerindeki adlar ve en çok kullanılanlar.

Kullanım: harita.py <kod klasörü> <hedef.md>
Yalnızca metin olarak okur; kodu çalıştırmaz, internete çıkmaz, yapay zekâ kullanmaz.
"""
import os
import re
import subprocess
import sys
from collections import Counter, defaultdict

ATLA = {"node_modules", "dist", "build", "out", "vendor", "target", "coverage", "venv", "__pycache__", "bin", "obj"}
SINIR = 24_000  # harita karakteri (yaklaşık 6.000 token)
BUYUK = 400_000  # bundan büyük dosya büyük ihtimalle üretilmiştir

JS = [
    r"^\s*export\s+(?:default\s+)?(?:async\s+)?(?:abstract\s+)?(?:function\*?|class|const|let|var|interface|type|enum)\s+([A-Za-z_$][\w$]*)",
    r"^(?:async\s+)?(?:function\*?|class)\s+([A-Za-z_$][\w$]*)",
]
TANIM = {
    ".py": [r"^(?:async\s+)?(?:def|class)\s+(\w+)"],
    ".go": [r"^func\s+(?:\([^)]*\)\s*)?(\w+)", r"^type\s+(\w+)"],
    ".rs": [r"^\s*pub(?:\([^)]*\))?\s+(?:async\s+)?(?:fn|struct|enum|trait)\s+(\w+)"],
    ".rb": [r"^\s*(?:def|class|module)\s+([\w.?!]+)"],
    ".php": [r"^\s*(?:(?:public|static|abstract|final)\s+)*(?:function|class|interface|trait)\s+(\w+)"],
}
for u in (".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".svelte"):
    TANIM[u] = JS
for u in (".java", ".kt", ".cs", ".swift", ".dart", ".scala"):
    TANIM[u] = [r"^\s*(?:(?:public|private|protected|internal|static|final|abstract|sealed|open|data|export)\s+)*(?:class|interface|enum|struct|record|object|protocol|fun|func)\s+(\w+)"]
for u in (".c", ".h", ".cc", ".cpp", ".hpp"):
    TANIM[u] = [r"^(?:typedef\s+)?(?:class|struct|enum)\s+(\w+)", r"^[A-Za-z_][\w\s*&:<>,]*?\b(\w+)\s*\([^;]*$"]
TANIM = {u: [re.compile(k, re.M) for k in v] for u, v in TANIM.items()}

GETIR = re.compile(
    r"""(?:\bfrom|\bimport|\brequire\s*\(|\bimport\s*\(|\#include|\brequire_relative)\s*["'<]([^"'>\n]+)["'>]"""
    r"""|^\s*from\s+([.\w]+)\s+import|^\s*import\s+(?:static\s+)?([\w.]+)|^\s*use\s+([\w:\\]+)""",
    re.M,
)


def dosyalar(kok):
    try:
        c = subprocess.run(
            ["git", "-C", kok, "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
            capture_output=True, check=True, timeout=60,
        ).stdout.decode("utf-8", "replace")
        ham = [y for y in c.split("\0") if y]
    except (OSError, subprocess.SubprocessError):
        ham = []
        for d, alt, ad in os.walk(kok):
            alt[:] = [a for a in alt if a not in ATLA and not a.startswith(".")]
            ham += [os.path.relpath(os.path.join(d, a), kok) for a in ad]
    for y in sorted({h.replace(os.sep, "/") for h in ham}):
        parca = y.split("/")
        tam = os.path.join(kok, y)
        if any(p in ATLA or p.startswith(".") for p in parca) or ".min." in parca[-1]:
            continue
        # Bağ (symlink) proje dışını gösterebilir; okunmaz.
        if os.path.splitext(y)[1].lower() in TANIM and os.path.isfile(tam) and not os.path.islink(tam):
            yield y


def govde(yol):
    """src/a/index.ts -> src/a, pkg/__init__.py -> pkg"""
    g = os.path.splitext(yol)[0]
    return re.sub(r"/(index|__init__|mod)$", "", g)


def coz(kaynak, hedef, govdeler, sonlar):
    """Bir import yazısını projedeki dosyaya çevirir; emin olunamazsa None."""
    if hedef.startswith((".", "/")) and "/" in hedef or hedef in (".", ".."):
        t = os.path.normpath(os.path.join(os.path.dirname(kaynak), hedef)).replace(os.sep, "/")
    elif hedef.startswith("."):  # python: ..paket.modul
        nokta = len(hedef) - len(hedef.lstrip("."))
        ust = kaynak.split("/")[:-nokta]
        t = "/".join(ust + [p for p in hedef.lstrip(".").split(".") if p])
    else:
        t = re.sub(r"^[@~]/", "", hedef)
        if "/" not in t and os.path.splitext(t)[1] not in TANIM:
            t = re.sub(r"::|\\|\.", "/", t)
    for aday in (t, os.path.splitext(t)[0]):
        aday = re.sub(r"/(index|__init__|mod)$", "", aday)
        if aday in govdeler:
            return govdeler[aday]
    son = sonlar.get(os.path.splitext(t)[0].split("/")[-1], [])
    uyan = [y for y in son if govde(y).endswith("/" + os.path.splitext(t)[0])]
    return uyan[0] if len(uyan) == 1 else None


def eski_notlar(hedef):
    """Elle yazılmış açıklamaları (— sonrası) korur."""
    try:
        with open(hedef, encoding="utf-8") as f:
            return dict(re.findall(r"^- `([^`]+)`[^—\n]*— (.+)$", f.read(), re.M))
    except OSError:
        return {}


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    kok, hedef = os.path.abspath(sys.argv[1]), sys.argv[2]
    if not os.path.isdir(kok):
        sys.exit(f"Klasör yok: {kok}")
    bilgi = {}
    for y in dosyalar(kok):
        tam = os.path.join(kok, y)
        if os.path.getsize(tam) > BUYUK:
            continue
        with open(tam, encoding="utf-8", errors="replace") as f:
            m = f.read()
        adlar = []
        for k in TANIM[os.path.splitext(y)[1].lower()]:
            adlar += [(x.start(), x.group(1)) for x in k.finditer(m)]
        adlar = list(dict.fromkeys(a for _, a in sorted(adlar)))
        bilgi[y] = (m.count("\n") + 1, adlar, {next(g for g in x.groups() if g) for x in GETIR.finditer(m)})
    if not bilgi:
        sys.exit("Haritası çıkarılacak kod dosyası bulunamadı.")

    govdeler = {}
    sonlar = defaultdict(list)
    for y in bilgi:
        govdeler.setdefault(govde(y), y)
        sonlar[govde(y).split("/")[-1]].append(y)
    kullanan = Counter()
    for y, (_, _, getir) in bilgi.items():
        for h in {coz(y, g, govdeler, sonlar) for g in getir} - {None, y}:
            kullanan[h] += 1

    def git(*a):
        try:
            return subprocess.run(["git", "-C", kok, *a], capture_output=True, text=True, timeout=30).stdout.strip()
        except (OSError, subprocess.SubprocessError):
            return ""

    notlar = eski_notlar(hedef)

    def satir(y):
        n, adlar, _ = bilgi[y]
        s = f"- `{y}` {n}"
        if kullanan[y]:
            s += f" ←{kullanan[y]}"
        if adlar:
            s += ": " + ", ".join(adlar[:12]) + (f" +{len(adlar) - 12}" if len(adlar) > 12 else "")
        return s + (f" — {notlar[y]}" if y in notlar else "")

    onem = sorted(bilgi, key=lambda y: (-kullanan[y], -bilgi[y][0], y))
    bas = [
        f"# Kod haritası: {os.path.basename(kok)}",
        f"{len(bilgi)} kod dosyası, {sum(b[0] for b in bilgi.values())} satır · commit {git('rev-parse', '--short', 'HEAD') or 'yok'}",
        "Biçim: `dosya` satır sayısı ←kaç dosya kullanıyor: içindeki adlar — açıklama. Yön gösterir; değiştirmeden önce gerçek dosyaya bak.",
        "",
        "## En çok kullanılanlar",
    ]
    merkez = [y for y in onem if kullanan[y] > 1][:15]
    bas += [satir(y) for y in merkez] or ["- (belirgin merkez yok)"]
    kalan = SINIR - sum(len(s) + 1 for s in bas)
    secilen = []
    for y in onem:
        if y in merkez:
            continue
        kalan -= len(satir(y)) + 1
        if kalan < 0:
            break
        secilen.append(y)
    klasor = defaultdict(list)
    for y in secilen:
        klasor[os.path.dirname(y) or "."].append(y)
    for k in sorted(klasor):
        bas += ["", f"## {k}"] + [satir(y) for y in sorted(klasor[k])]
    eksik = len(bilgi) - len(merkez) - len(secilen)
    if eksik:
        bas += ["", f"{eksik} küçük ya da az kullanılan dosya sığmadı; onlar için Grep kullan."]
    metin = "\n".join(bas) + "\n"
    os.makedirs(os.path.dirname(os.path.abspath(hedef)), exist_ok=True)
    with open(hedef, "w", encoding="utf-8") as f:
        f.write(metin)
    print(f"{hedef}: {len(bilgi)} dosya, {len(metin)} karakter (yaklaşık {len(metin) // 4} token)")


if __name__ == "__main__":
    main()
