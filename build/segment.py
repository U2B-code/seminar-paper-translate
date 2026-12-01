"""Classify blocks, join hyphenated words, split sentences and paragraph units.

Input : build/out/tokens.json
Output: build/out/doc.json            tokens + stream/sentence/unit/key annotations
        build/out/sentences_en.tsv    id <TAB> kind <TAB> english sentence  (source for translation)
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "build", "out")

ABBR = {"al.", "fig.", "figs.", "e.g.", "i.e.", "vs.", "no.", "vol.", "dr.", "pp.",
        "int.", "j.", "prof.", "ph.d.", "telemed.", "appl.", "eq.", "etc.", "sec.", "approx."}

MATH_DISPLAY = {"X": "∑"}  # CMEX10 'X' slot is the big summation sign


def load():
    with open(os.path.join(OUT, "tokens.json")) as f:
        return json.load(f)


def block_kind(p, blk, toks):
    first = toks[0]
    y0 = min(t["y0"] for t in toks)
    text = " ".join(t["t"] for t in toks)
    if y0 < 55:
        return "hdr"
    if first["f"] == "bi" and (first["t"].startswith("Fig") or first["t"] == "Table"):
        return "cap"
    if any(t["font"] in ("CMEX10",) for t in toks) or (p == 5 and blk in (4, 5, 6, 7)):
        return "eq"
    if p == 0 and blk == 14:
        return "foot"
    if p == 0 and blk in (2, 4, 6, 7, 8, 9):
        return "front"
    if p == 0 and blk == 3:
        return "title"
    return "body"


def main():
    data = load()
    toks = data["tokens"]
    for i, t in enumerate(toks):
        t["i"] = i
        if t["font"] == "CMEX10" and t["t"] in MATH_DISPLAY:
            t["t"] = MATH_DISPLAY[t["t"]]
    # group by block
    blocks = {}
    order = []
    for t in toks:
        key = (t["p"], t["blk"])
        if key not in blocks:
            blocks[key] = []
            order.append(key)
        blocks[key].append(t)
    kinds = {k: block_kind(k[0], k[1], blocks[k]) for k in order}

    # references + bios: everything after the "References" heading on p13
    in_refs = False
    for k in order:
        b = blocks[k]
        if b[0]["t"] == "References" and b[0]["f"] == "b":
            in_refs = True
            kinds[k] = "body"  # heading itself
            continue
        if in_refs and kinds[k] == "body":
            kinds[k] = "ref"
    # bios: p14 blocks with bold author name at start
    for k in order:
        if k[0] == 13 and kinds[k] == "ref":
            b = blocks[k]
            if b[0]["f"] == "b":
                kinds[k] = "bio"
    for k in order:
        for t in blocks[k]:
            t["kind"] = kinds[k]
            if k == (0, 5) and t["f"] == "i":
                t["kind"] = "front"

    # visual lines inside a block (fitz sometimes splits a visual line)
    for k in order:
        b = blocks[k]
        vlines = []
        for t in b:
            for vl in vlines:
                if abs(vl["base"] - t["base"]) < 2.5 or (t["f"] == "m" or t["sz"] < 8.5) and vl["y0"] - 1 <= (t["y0"] + t["y1"]) / 2 <= vl["y1"] + 1:
                    vl["toks"].append(t)
                    break
            else:
                vlines.append({"base": t["base"], "y0": t["y0"], "y1": t["y1"], "toks": [t]})
        vlines.sort(key=lambda v: v["base"])
        for n, vl in enumerate(vlines):
            vl["toks"].sort(key=lambda t: t["x0"])
            for j, t in enumerate(vl["toks"]):
                t["vl"] = f"{k[0]}-{k[1]}-{n}"
                t["eol"] = j == len(vl["toks"]) - 1
                prev = vl["toks"][j - 1] if j else None
                gap_lim = 2.6 if (t["f"] == "m" or (prev and prev["f"] == "m")) else 1.0
                t["sp"] = True if prev is None else (t["x0"] - prev["x1"] > gap_lim)
                if prev is not None and t["sz"] < prev["sz"] - 1.5 and t["y1"] < prev["y1"] - 1:
                    t["sup"] = True
        blocks[k] = [t for vl in vlines for t in vl["toks"]]

    # stream order: rebuild token list in block order
    seq = [t for k in order for t in blocks[k]]

    # streams: body is one continuous stream (skipping other kinds); others per block
    def stream_of(t):
        if t["kind"] in ("body", "ref"):
            return t["kind"]
        return f"{t['kind']}:{t['p']}:{t['blk']}" + ("i" if t["f"] == "i" and (t["p"], t["blk"]) == (0, 5) else "")

    words = set(re.sub(r"[^\w\-]", "", t["t"]).lower() for t in toks)

    # hyphen joins
    streams = {}
    for t in seq:
        streams.setdefault(stream_of(t), []).append(t)
    joins = []
    for name, st in streams.items():
        for a, b in zip(st, st[1:]):
            if a["eol"] and a["t"].endswith("-") and len(a["t"]) > 1 and a["f"] != "m" \
                    and (b["t"][:1].islower() or (a["f"] == "b" and a["t"].isupper() and b["t"].isupper())) and a["kind"] not in ("hdr",):
                left = re.sub(r"^[^\w]+", "", a["t"][:-1])
                right = re.sub(r"[^\w\-]+$", "", b["t"])
                joined_plain = (left + right).lower()
                joined_hy = (left + "-" + right).lower()
                keep_hyphen = joined_hy in words and joined_plain not in words
                if left.lower() in ("age", "two", "three", "real", "self", "non", "multi", "low", "high",
                                    "well", "tree", "context", "location", "gait", "time", "distance",
                                    "sensor", "learning", "short", "long", "motion", "machine", "web",
                                    "message", "general", "acceleration") and right.lower() not in ("ness",):
                    keep_hyphen = keep_hyphen or joined_plain not in words
                a["hy"] = "keep" if keep_hyphen else "drop"
                a["join"] = b["i"]
                b["joined_from"] = a["i"]
                joins.append(f"{a['t']}|{b['t']} -> {(left + ('-' if keep_hyphen else '') + right)}")

    # keys
    def norm(s):
        s = s.replace("’", "'").replace("‘", "'")
        s = re.sub(r"^[^\w]+", "", s)
        s = re.sub(r"[^\w%]+$", "", s)
        s = re.sub(r"'s$", "", s)
        return s

    # word groups: tokens glued together without a space on the same visual line
    groups = []
    for t in seq:
        if groups and not t["sp"] and groups[-1][-1]["vl"] == t["vl"] and not t.get("sup") \
                and t["x0"] >= groups[-1][-1]["x0"]:
            groups[-1].append(t)
        else:
            groups.append([t])
    for g in groups:
        txt = "".join(x["t"] for x in g)
        for x in g:
            x["k"] = norm(txt)
            x["g"] = g[0]["i"]
    for t in seq:
        if "join" in t:
            b = toks[t["join"]]
            left = norm(t["t"][:-1]) if t["t"].endswith("-") else norm(t["t"])
            left = re.sub(r"-$", "", norm(t["t"][:-1] if t["t"].endswith("-") else t["t"]))
            whole = left + ("-" if t["hy"] == "keep" else "") + norm(b["t"])
            for x in seq:
                if x.get("g") in (t.get("g"), b.get("g")):
                    x["k"] = whole

    # sentence split per stream
    sentences = []

    def flush(cur, kind):
        if cur:
            sid = f"s{len(sentences)+1:04d}"
            text = ""
            for t in cur:
                piece = t["t"]
                if "joined_from" in t:
                    text += piece
                    continue
                if text and t["sp"] or (text and not t.get("_same_line")):
                    text += " "
                if "join" in t:
                    piece = piece[:-1] + ("-" if t["hy"] == "keep" else "")
                text += piece
            text = re.sub(r"\s+", " ", text).strip()
            for t in cur:
                t["s"] = sid
            sentences.append({"id": sid, "kind": kind, "en": text, "tok": [t["i"] for t in cur]})

    for name, st in streams.items():
        kind = name.split(":")[0]
        # mark same-visual-line flags for spacing
        for a, b in zip(st, st[1:]):
            b["_same_line"] = a["vl"] == b["vl"]
        if kind in ("hdr", "eq"):
            # each visual line is one unit, no sentence translation
            continue
        if kind == "ref":
            # one "sentence" per reference entry (starts with [n])
            cur = []
            for t in st:
                if re.match(r"^\[\d+\]$", t["t"]) and t["x0"] < 330 and (t["x0"] < 60 or 300 < t["x0"] < 304):
                    flush(cur, "ref")
                    cur = []
                cur.append(t)
            flush(cur, "ref")
            continue
        cur = []
        i = 0
        while i < len(st):
            t = st[i]
            # headings: a visual line whose tokens are all bold (body) -> own sentence
            if kind == "body" and t["f"] == "b":
                vl = [x for x in st if x["vl"] == t["vl"]]
                if all(x["f"] == "b" for x in vl) and (not cur or cur[-1]["vl"] != t["vl"]):
                    flush(cur, kind)
                    cur = vl[:]
                    i += len(vl)
                    # multi-line headings (e.g. "6. EVALUATION OF ... / BASED ... MOD- / ELS")
                    while i < len(st) and st[i]["f"] == "b" and not cur[-1]["t"].endswith("."):
                        vl2 = [x for x in st if x["vl"] == st[i]["vl"]]
                        if not all(x["f"] == "b" for x in vl2) or st[i]["p"] != cur[-1]["p"] \
                                or re.match(r"^\d+(\.\d+)*\.?$", vl2[0]["t"]):
                            break
                        cur += vl2
                        i += len(vl2)
                    flush(cur, "head")
                    cur = []
                    continue
            if kind in ("front", "cap") and t["f"] in ("b", "bi", "i") and cur and cur[-1]["f"] not in ("b", "bi", "i") and t["t"] in ("Keywords:", "Article"):
                flush(cur, kind)
                cur = []
            cur.append(t)
            nxt = st[i + 1] if i + 1 < len(st) else None
            word = t["t"]
            if "join" in t:
                i += 1
                continue
            stripped = re.sub(r"[)\]”\"']+$", "", word)
            end = False
            if stripped.endswith((".", "?", "!")):
                low = stripped.lower()
                if low in ABBR or re.fullmatch(r"[A-Z]\.", stripped) or re.fullmatch(r"([A-Z]\.){2,}", stripped):
                    end = False
                elif nxt is None:
                    end = True
                else:
                    n0 = nxt["t"][:1]
                    end = n0.isupper() or n0.isdigit() or n0 in "[(“\"•"
            if word.endswith(":") and nxt is not None and nxt["blk"] != t["blk"] and nxt["p"] == t["p"] \
                    and nxt["y0"] - t["y1"] > 20:
                end = True
            if t["f"] == "bi" and word.endswith(":") and kind == "cap":
                end = True  # "Fig.1:" label is its own piece
            if word == "•":
                pass
            if nxt is not None and nxt["t"] == "•":
                end = True
            # front matter: each visual line of history/meta is its own sentence
            if kind in ("front", "foot") and nxt is not None and nxt["vl"] != t["vl"] and name.split(":")[2] in ("7", "8", "9", "2", "4"):
                end = True
            # "ABSTRACT" / "Article information:" heading lines inside the abstract block
            if kind == "body" and nxt is not None and t["f"] in ("b", "i") and nxt["f"] != t["f"] and nxt["vl"] != t["vl"] and all(x["f"] == t["f"] for x in cur):
                end = True
            if end:
                flush(cur, "head" if all(x["f"] in ("b", "bi") for x in cur) else kind)
                cur = []
            i += 1
        flush(cur, kind)

    # paragraph units (for Thai mode): within a block, a new unit starts at an indented
    # visual line, at a heading, or at a bullet
    units = []
    for k in order:
        b = blocks[k]
        kind = kinds[k]
        minx = min(t["x0"] for t in b)
        maxx = max(t["x1"] for t in b)
        cur_unit = None
        last_vl = None
        last_head = None
        prev_line = None
        for t in b:
            if t["vl"] != last_vl:
                first = t
                vl = [x for x in b if x["vl"] == t["vl"]]
                prev_ended = prev_line is None or prev_line[-1]["x1"] < maxx - 12 or \
                    re.search(r"[.:]$", prev_line[-1]["t"]) is not None
                prev_line = vl
                is_head = all(x["f"] in ("b", "bi") for x in vl) and kind in ("body", "bio", "front", "title")
                if kind == "body" and t["t"] in ("ABSTRACT",):
                    is_head = True
                new = (cur_unit is None or kind in ("hdr", "eq")
                       or first["x0"] - minx > 7 and kind in ("body", "bio") and prev_ended
                       or (is_head and not last_head) or (last_head and not is_head)
                       or first["t"] == "•"
                       or (kind == "front" and k[1] in (2, 7, 8, 9))
                       or (kind == "ref" and re.match(r"^\[\d+\]$", first["t"])))
                # abstract block: "Article information:" sits on the first line at the right
                if new:
                    cur_unit = {"id": f"u{len(units)+1:04d}", "p": k[0], "kind": kind, "tok": []}
                    units.append(cur_unit)
                last_vl = t["vl"]
                last_head = is_head
            # abstract right-hand "Article information:" label → its own unit
            if k == (0, 5) and t["f"] == "i":
                lab = next((u for u in units if u.get("label") == "artinfo"), None)
                if lab is None:
                    lab = {"id": f"u{len(units)+1:04d}", "p": 0, "kind": "front", "tok": [], "label": "artinfo"}
                    units.append(lab)
                lab["tok"].append(t["i"])
                t["u"] = lab["id"]
                continue
            cur_unit["tok"].append(t["i"])
            t["u"] = cur_unit["id"]

    # unit boxes
    tokd = {t["i"]: t for t in seq}
    for u in units:
        ts = [tokd[i] for i in u["tok"]]
        u["box"] = [round(min(t["x0"] for t in ts), 2), round(min(t["y0"] for t in ts), 2),
                    round(max(t["x1"] for t in ts), 2), round(max(t["y1"] for t in ts), 2)]
        u["sz"] = max(set(t["sz"] for t in ts), key=[t["sz"] for t in ts].count)
        u["f"] = max(set(t["f"] for t in ts), key=[t["f"] for t in ts].count)

    for t in seq:
        t.pop("_same_line", None)
        t.pop("font", None)
    with open(os.path.join(OUT, "doc.json"), "w") as f:
        json.dump({"w": data["w"], "h": data["h"], "n": data["n"], "tokens": seq,
                   "sentences": sentences, "units": units}, f, ensure_ascii=False)
    with open(os.path.join(OUT, "sentences_en.tsv"), "w") as f:
        for s in sentences:
            f.write(f"{s['id']}\t{s['kind']}\t{s['en']}\n")
    with open(os.path.join(OUT, "joins.txt"), "w") as f:
        f.write("\n".join(joins))
    from collections import Counter
    print(len(sentences), "sentences", Counter(s["kind"] for s in sentences), len(units), "units", len(joins), "joins")


if __name__ == "__main__":
    main()
