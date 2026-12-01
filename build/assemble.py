"""Join layout + translations + glossary into site/data/content.js and check coverage.

Fails (exit 1) when any body/caption/front/bio word has no glossary meaning or any
non-reference sentence has no Thai translation.
"""
import glob, json, os, re, sys
from collections import Counter, defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, "build")
OUT = os.path.join(B, "out")
SITE = os.path.join(ROOT, "site", "data")

STRICT_KINDS = {"body", "cap", "front", "title", "foot", "bio"}


def load_doc():
    with open(os.path.join(OUT, "doc.json")) as f:
        return json.load(f)


def check_frozen():
    cur = open(os.path.join(OUT, "sentences_en.tsv")).read()
    frozen = open(os.path.join(B, "sentences_en.frozen.tsv")).read()
    if cur != frozen:
        print("ERROR: sentence segmentation changed since translations were written "
              "(build/out/sentences_en.tsv != build/sentences_en.frozen.tsv)")
        sys.exit(1)


def load_th():
    th = {}
    for f in sorted(glob.glob(os.path.join(B, "th", "*.tsv"))):
        for line in open(f):
            line = line.rstrip("\n")
            if not line:
                continue
            i, _guard, t = line.split("\t")
            th[i] = t
    return th


def load_gloss():
    entries, index, phrases, dups = [], {}, {}, []
    for f in sorted(glob.glob(os.path.join(B, "gloss", "*.tsv"))):
        for line in open(f):
            line = line.rstrip("\n")
            if not line or line.startswith("#"):
                continue
            parts = (line.split("\t") + ["", "", "", "", ""])[:5]
            forms, pos, th, alt, note = parts
            forms = [x.strip().lower() for x in forms.split("|") if x.strip()]
            e = {"h": forms[0], "pos": pos, "th": th, "alt": alt, "note": note}
            eid = len(entries)
            entries.append(e)
            for fm in forms:
                tgt = phrases if " " in fm else index
                if fm in tgt:
                    dups.append(fm)
                    continue
                tgt[fm] = eid
    return entries, index, phrases, dups


def lemma_candidates(w):
    c = [w]
    if w.endswith("'s"):
        c.append(w[:-2])
    if w.endswith("ies"):
        c.append(w[:-3] + "y")
    if w.endswith("es"):
        c.append(w[:-2])
    if w.endswith("s"):
        c.append(w[:-1])
    if w.endswith("ied"):
        c.append(w[:-3] + "y")
    if w.endswith("ed"):
        c += [w[:-2], w[:-1]]
        if len(w) > 4 and w[-3] == w[-4]:
            c.append(w[:-3])
    if w.endswith("ing"):
        c += [w[:-3], w[:-3] + "e"]
        if len(w) > 5 and w[-4] == w[-5]:
            c.append(w[:-4])
    if w.endswith("ily"):
        c.append(w[:-3] + "y")
    if w.endswith("ly"):
        c.append(w[:-2])
    return c


SYN = {
    "num": {"h": "#", "pos": "num.", "th": "ตัวเลข / ค่าตัวเลข", "alt": "", "note": ""},
    "link": {"h": "link", "pos": "", "th": "ลิงก์เว็บไซต์ / อีเมล / รหัสอ้างอิง", "alt": "", "note": ""},
    "name": {"h": "name", "pos": "name", "th": "ชื่อเฉพาะ (ชื่อบุคคล / สถานที่ / หน่วยงาน / วารสาร)", "alt": "", "note": "ไม่ต้องแปล"},
    "init": {"h": "init", "pos": "abbr.", "th": "อักษรย่อชื่อบุคคล (initial)", "alt": "", "note": ""},
    "sym": {"h": "sym", "pos": "sym.", "th": "สัญลักษณ์ / ตัวแปรในสมการ", "alt": "", "note": ""},
    "fig": {"h": "fig", "pos": "n.", "th": "รูปที่ (อ้างถึงรูปในบทความ)", "alt": "", "note": ""},
}


def main():
    check_frozen()
    doc = load_doc()
    th = load_th()
    entries, index, phrases, dups = load_gloss()
    syn_ids = {}
    for k, e in SYN.items():
        syn_ids[k] = len(entries)
        entries.append(e)

    toks = doc["tokens"]
    tokd = {t["i"]: t for t in toks}
    sents = doc["sentences"]
    units = doc["units"]

    # --- resolve each token's lookup key to a glossary entry
    missing = defaultdict(list)
    for t in toks:
        k = t.get("k", "")
        t["e"] = None
        t["lem"] = 0
        if not k:
            continue
        kl = k.lower()
        hit = None
        for n, cand in enumerate(lemma_candidates(kl)):
            if cand in index:
                hit = index[cand]
                t["lem"] = 1 if n else 0
                break
        if hit is None and "-" in kl:
            # compound fallback: try the full form without hyphen, then its last part
            if kl.replace("-", "") in index:
                hit = index[kl.replace("-", "")]
        if hit is None:
            if re.match(r"^fig\.?\d", kl):
                hit = syn_ids["fig"]
            elif "@" in kl or "http" in kl or "www" in kl or re.match(r"^10\.\d+/", kl) or "/" in kl and ("." in kl or t["kind"] == "ref") or (t["kind"] == "ref" and kl.count("-") >= 3):
                hit = syn_ids["link"]
            elif re.search(r"\d", kl):
                hit = syn_ids["num"]
            elif t["f"] == "m" or t["kind"] == "eq":
                hit = syn_ids["sym"]
            elif re.fullmatch(r"[a-z]", kl) and t["kind"] in ("ref", "bio", "front", "foot"):
                hit = syn_ids["init"]
            elif t["kind"] in ("ref", "hdr") and k[:1].isupper():
                hit = syn_ids["name"]
            elif t["kind"] in ("bio", "front", "foot", "title") and k[:1].isupper() and kl not in index:
                hit = syn_ids["name"]
        t["e"] = hit
        if hit is None:
            missing[t["kind"]].append(k)

    # --- phrase matching inside each sentence (word-level, longest first)
    maxlen = max(len(p.split()) for p in phrases)
    phrase_spans = []
    for s in sents:
        words = []  # (key_lower, [token ids])
        for ti in s["tok"]:
            t = tokd[ti]
            if "joined_from" in t:
                words[-1][1].append(ti) if words else None
                continue
            if words and words[-1][2] == t.get("g") and t.get("g") is not None:
                words[-1][1].append(ti)
                continue
            words.append([re.sub(r"[^\w\-%/]+$", "", re.sub(r"^[^\w]+", "", (t.get("k") or "").lower())), [ti], t.get("g")])
        i = 0
        while i < len(words):
            found = None
            for L in range(min(maxlen, len(words) - i), 1, -1):
                cand = " ".join(w[0] for w in words[i:i + L])
                if cand in phrases:
                    found = (L, phrases[cand])
                    break
            if found:
                L, pid = found
                span_id = len(phrase_spans)
                ids = [ti for w in words[i:i + L] for ti in w[1]]
                phrase_spans.append({"e": pid, "t": ids})
                for ti in ids:
                    tokd[ti].setdefault("ph", []).append(span_id)
                i += L
            else:
                i += 1

    # --- sentences: Thai
    sent_index = {s["id"]: n for n, s in enumerate(sents)}
    miss_th = [s["id"] for s in sents if s["kind"] != "ref" and s["id"] not in th]

    # --- units: Thai text built from sentences (majority rule)
    unit_index = {u["id"]: n for n, u in enumerate(units)}
    owner = {}
    for s in sents:
        cnt = Counter(tokd[ti].get("u") for ti in s["tok"])
        owner[s["id"]] = cnt.most_common(1)[0][0]
    unit_th = defaultdict(list)
    for s in sents:
        if s["id"] in th:
            unit_th[owner[s["id"]]].append((sent_index[s["id"]], th[s["id"]]))
    unit_own = defaultdict(list)
    for s in sents:
        unit_own[owner[s["id"]]].append(sent_index[s["id"]])
    out_units = []
    for u in units:
        parts = unit_th.get(u["id"])
        has_sent = any(tokd[ti].get("s") for ti in u["tok"])
        if parts:
            txt = " ".join(p for _, p in sorted(parts))
        elif u["kind"] in ("hdr", "eq", "ref"):
            txt = None
        elif has_sent:
            txt = "…"  # fragment of a sentence translated in a neighbouring block
        else:
            txt = None
        out_units.append({"p": u["p"], "b": u["box"], "sz": u["sz"], "f": u["f"], "k": u["kind"], "th": txt,
                          "s": sorted(set(sent_index[tokd[ti]["s"]] for ti in u["tok"] if tokd[ti].get("s"))),
                          "o": sorted(unit_own.get(u["id"], []))})

    # --- pages payload
    pages = [[] for _ in range(doc["n"])]
    for t in toks:
        rec = [round(t["x0"], 1), round(t["y0"], 1), round(t["x1"], 1), round(t["y1"], 1),
               round(t["base"], 1), t["sz"], t["f"], t["t"],
               t["e"] if t["e"] is not None else -1,
               sent_index.get(t.get("s"), -1),
               unit_index.get(t.get("u"), -1),
               t.get("ph", []),
               t.get("k") or "",
               1 if t.get("lem") else 0,
               1 if t.get("sup") else 0]
        pages[t["p"]].append(rec)
    out_sents = [{"en": s["en"], "th": th.get(s["id"]), "k": s["kind"]} for s in sents]
    used = set(t["e"] for t in toks if t["e"] is not None) | set(p["e"] for p in phrase_spans)
    payload = {"w": doc["w"], "h": doc["h"], "n": doc["n"], "pages": pages, "sents": out_sents,
               "units": out_units, "gloss": entries, "phr": [p["e"] for p in phrase_spans]}
    os.makedirs(SITE, exist_ok=True)
    with open(os.path.join(SITE, "content.js"), "w") as f:
        f.write("window.PAPER=")
        json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")

    # --- report
    print(f"tokens {len(toks)}, sentences {len(sents)}, units {len(units)}, gloss entries {len(entries)}, "
          f"phrase spans {len(phrase_spans)}, entries used {len(used)}")
    if dups:
        print("duplicate glossary forms (first kept):", " ".join(sorted(set(dups))))
    strict_missing = {k: v for k, v in missing.items() if k in STRICT_KINDS}
    other_missing = {k: v for k, v in missing.items() if k not in STRICT_KINDS}
    for k, v in strict_missing.items():
        print(f"MISSING [{k}] {len(set(v))}: " + " ".join(sorted(set(v), key=str.lower)))
    for k, v in other_missing.items():
        print(f"missing (non-strict) [{k}] {len(set(v))}: " + " ".join(sorted(set(v), key=str.lower)))
    if miss_th:
        print("MISSING THAI:", miss_th)
    if strict_missing or miss_th:
        sys.exit(1)
    print("coverage OK: every word and sentence has a translation")


if __name__ == "__main__":
    main()
