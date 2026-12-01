"""Extract word-level layout + text-free page backgrounds from the paper PDF.

Outputs
  build/out/tokens.json   every word token with position, font class, block/line ids
  build/out/listing.txt   human-readable dump (page / block / line) for checking
  site/pages/pNN.png      page background (images + vector art, text removed)
"""
import json, os, sys, unicodedata
import fitz

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(ROOT, "Detection for Elderly Care.pdf")
OUT = os.path.join(ROOT, "build", "out")
PAGES = os.path.join(ROOT, "site", "pages")
os.makedirs(OUT, exist_ok=True)
os.makedirs(PAGES, exist_ok=True)

# T1 (Cork) / OT1 ligature slots that some embedded fonts expose as control chars
LIG = {0x1B: "ff", 0x1C: "fi", 0x1D: "fl", 0x1E: "ffi", 0x1F: "ffl",
       0x0B: "ff", 0x0C: "fi", 0x0D: "fl", 0x0E: "ffi", 0x0F: "ffl"}

BOLD = {"F107", "F110", "F112", "CMBX10", "CMBX8", "Cmbx12"}
ITAL = {"CMTI10", "F111"}
BOLDITAL = {"CMBXTI10"}
MONO = {"CMTT10"}
MATH = {"CMMI10", "CMMI6", "CMMI7", "CMSY10", "CMSY7", "CMEX10"}


def fclass(font):
    if font in BOLD: return "b"
    if font in ITAL: return "i"
    if font in BOLDITAL: return "bi"
    if font in MONO: return "tt"
    if font in MATH: return "m"
    return "r"


def clean_char(c):
    o = ord(c) if c else 0
    if o in LIG:
        return LIG[o]
    if o < 32:
        return ""
    return unicodedata.normalize("NFKC", c)


def main():
    doc = fitz.open(PDF)
    tokens = []
    listing = []
    for pno, page in enumerate(doc):
        rd = page.get_text("rawdict")
        redact_rects = []
        for bno, b in enumerate(rd["blocks"]):
            if b.get("type") != 0:
                continue
            for lno, l in enumerate(b["lines"]):
                redact_rects.append(fitz.Rect(l["bbox"]))
                cur = None
                line_tokens = []
                for s in l["spans"]:
                    fc = fclass(s["font"])
                    sz = round(s["size"], 2)
                    for ch in s["chars"]:
                        c = clean_char(ch["c"])
                        x0, y0, x1, y1 = ch["bbox"]
                        if c.strip() == "":
                            cur = None
                            continue
                        same = (cur is not None and cur["f"] == fc and abs(cur["sz"] - sz) < 0.01
                                and abs(cur["base"] - ch["origin"][1]) < 0.6
                                and x0 - cur["x1"] < 1.2)
                        if not same:
                            cur = {"p": pno, "blk": bno, "ln": lno, "t": "", "f": fc, "sz": sz,
                                   "base": round(ch["origin"][1], 2), "x0": x0, "y0": y0,
                                   "x1": x1, "y1": y1, "font": s["font"]}
                            line_tokens.append(cur)
                        cur["t"] += c
                        cur["x1"] = max(cur["x1"], x1)
                        cur["y0"] = min(cur["y0"], y0)
                        cur["y1"] = max(cur["y1"], y1)
                for t in line_tokens:
                    for k in ("x0", "y0", "x1", "y1"):
                        t[k] = round(t[k], 2)
                tokens.extend(line_tokens)
                listing.append(f"p{pno+1} b{bno} l{lno} [{l['bbox'][0]:.0f},{l['bbox'][1]:.0f}] "
                               + " ".join(t["t"] + ("" if t["f"] == "r" else "{" + t["f"] + "}")
                                          for t in line_tokens))
        # background: remove text, keep images + vector art
        for r in redact_rects:
            page.add_redact_annot(r, fill=False)
        page.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE,
                              graphics=fitz.PDF_REDACT_LINE_ART_NONE,
                              text=fitz.PDF_REDACT_TEXT_REMOVE)
        pix = page.get_pixmap(dpi=150)
        pix.save(os.path.join(PAGES, f"p{pno+1:02d}.png"))
    with open(os.path.join(OUT, "tokens.json"), "w") as f:
        json.dump({"w": round(doc[0].rect.width, 2), "h": round(doc[0].rect.height, 2),
                   "n": doc.page_count, "tokens": tokens}, f, ensure_ascii=False)
    with open(os.path.join(OUT, "listing.txt"), "w") as f:
        f.write("\n".join(listing))
    print(f"{len(tokens)} tokens, {doc.page_count} pages")


if __name__ == "__main__":
    main()
