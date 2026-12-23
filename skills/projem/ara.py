#!/usr/bin/env python3
"""Bütün dosyaları okumadan yalnızca ilgili parçaları bulur.

Kullanım: ara.py <klasör | dosya | tablo.csv> <aranan sözler> [-n adet]
Çıktı: dosya:satır ve kısa alıntı, en ilgili önce. Yalnızca okur; internete çıkmaz, yapay zekâ kullanmaz.
"""
import csv
import math
import os
import re
import subprocess
import sys
from collections import Counter

ATLA = {"node_modules", "dist", "build", "out", "vendor", "target", "coverage", "venv", "__pycache__", "bin", "obj"}
UZANTI = set(".md .txt .rst .csv .json .yaml .yml .toml .ini .html .css .scss .sql .sh .ps1 .py .js .jsx .ts .tsx .mjs .cjs .vue .svelte .go .rs .rb .php .java .kt .cs .swift .dart .c .h .cc .cpp .hpp".split())
GIZLI = re.compile(r"(^|/)(\.env[^/]*|[^/]*\.(pem|key|p12|pfx)|id_(rsa|ed25519)[^/]*|credentials[^/]*|secrets?\.[^/]+|package-lock\.json|[^/]*\.lock)$", re.I)
BUYUK = 1_000_000
PARCA = 40  # satır
ALINTI = 6
CUMLE = 160
TOPLAM = 6_000  # çıktı karakteri (yaklaşık 1.500 token)
KUCUK = str.maketrans("ığüşöçâîû", "igusocaiu")


def sozler(metin):
    """camelCase ve yılan_adları ayırır; Türkçe ekler için ilk 5 harfi de ekler."""
    metin = re.sub(r"([a-z0-9])([A-Z])", r"\1 \2", metin).replace("İ", "i").lower().translate(KUCUK)
    sonuc = []
    for s in re.findall(r"[^\W_]{2,}", metin):
        sonuc.append(s)
        if len(s) > 5:
            sonuc.append(s[:5] + "~")
    return sonuc


def dosyalar(kok):
    if os.path.isfile(kok):
        if not GIZLI.search(kok):
            yield kok
        return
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
    for y in sorted(set(ham)):
        y = y.replace(os.sep, "/")
        tam = os.path.join(kok, y)
        if any(p in ATLA for p in y.split("/")) or ".min." in y or GIZLI.search(y):
            continue
        # Bağ (symlink) klasörün dışını gösterebilir; okunmaz.
        if os.path.splitext(y)[1].lower() in UZANTI and os.path.isfile(tam) and not os.path.islink(tam) and os.path.getsize(tam) <= BUYUK:
            yield tam


def parcalar(yol):
    """(satır no, satırlar) — başlıkta ya da PARCA satırda bir böler."""
    with open(yol, encoding="utf-8", errors="replace") as f:
        satir = f.read().split("\n")
    bas = 0
    for i in range(1, len(satir) + 1):
        if i == len(satir) or i - bas >= PARCA or (yol.endswith(".md") and re.match(r"#{1,4} ", satir[i])):
            if any(s.strip() for s in satir[bas:i]):
                yield bas + 1, satir[bas:i]
            bas = i


def sirala(belgeler, sorgu):
    """BM25: seyrek söz daha değerlidir, uzun parça avantaj almaz."""
    sayim = [Counter(b) for b in belgeler]
    ort = sum(len(b) for b in belgeler) / max(len(belgeler), 1) or 1
    puan = [0.0] * len(belgeler)
    for s in dict.fromkeys(sorgu):
        gecen = sum(1 for c in sayim if s in c)
        if not gecen:
            continue
        agirlik = math.log(1 + (len(belgeler) - gecen + 0.5) / (gecen + 0.5)) * (0.5 if s.endswith("~") else 1)
        for i, c in enumerate(sayim):
            if s in c:
                puan[i] += agirlik * c[s] * 2.2 / (c[s] + 1.2 * (0.25 + 0.75 * len(belgeler[i]) / ort))
    return [(p, i) for p, i in sorted(((p, i) for i, p in enumerate(puan)), key=lambda x: (-x[0], x[1])) if p > 0]


def kisalt(s, n):
    s = " ".join(s.split())
    return s if len(s) <= n else s[: n - 1] + "…"


def tablo_ara(yol, sorgu, adet):
    with open(yol, encoding="utf-8-sig", newline="") as f:
        satir = list(csv.DictReader(f))
    for _, i in sirala([sozler(" ".join(str(v) for v in s.values() if v)) for s in satir], sorgu)[:adet]:
        yield " | ".join(f"{k}: {kisalt(str(v), CUMLE)}" for k, v in satir[i].items() if k and v and k != "No")


def metin_ara(kok, sorgu, adet):
    hepsi = []
    for yol in dosyalar(kok):
        ad = sozler(os.path.relpath(yol, kok) if os.path.isdir(kok) else "")
        hepsi += [(yol, no, s, ad + sozler("\n".join(s))) for no, s in parcalar(yol)]
    aranan = set(sorgu)
    for _, i in sirala([h[3] for h in hepsi], sorgu)[:adet]:
        yol, no, satir, _ = hepsi[i]
        # Parçanın içinde sözlerin en yoğun olduğu yeri göster.
        isabet = [len(aranan & set(sozler(s))) for s in satir]
        bas = max(range(len(satir)), key=lambda j: (sum(isabet[j:j + ALINTI]), isabet[j], -j))
        yield "\n".join([f"{yol}:{no + bas}"] + [f"  {kisalt(s, CUMLE)}" for s in satir[bas:bas + ALINTI] if s.strip()])


def main():
    arg = sys.argv[1:]
    adet = 5
    if "-n" in arg[:-1]:
        i = arg.index("-n")
        if not arg[i + 1].isdigit():
            sys.exit(__doc__)
        adet = min(max(int(arg[i + 1]), 1), 20)
        del arg[i:i + 2]
    if len(arg) < 2:
        sys.exit(__doc__)
    kok, sorgu = arg[0], sozler(" ".join(arg[1:]))
    if not os.path.exists(kok):
        sys.exit(f"Bulunamadı: {kok}")
    bul = tablo_ara if kok.lower().endswith(".csv") else metin_ara
    kalan = TOPLAM
    for s in bul(kok, sorgu, adet):
        if kalan < len(s) and kalan < TOPLAM:
            break
        print(s)
        kalan -= len(s)
    if kalan == TOPLAM:
        print("Eşleşme yok. Başka sözle ya da Grep ile dene.")


if __name__ == "__main__":
    main()
