#!/usr/bin/env python3
"""
Build a page-numbered Contents section for a markdown doc, using the page
destinations recorded in a previously generated PDF's outline tree.

  pdf-contents.py <markdown.md> <reference.pdf>

Prints "level<TAB>page<TAB>heading" for every heading it could place.
"""
import re
import sys
import unicodedata


def load_objects(data):
    objs = {}
    for m in re.finditer(rb"(?m)^(\d+) 0 obj\n", data):
        start = m.end()
        end = data.find(b"endobj", start)
        if end == -1:
            continue
        objs[int(m.group(1))] = data[start:end]
    return objs


def page_order(data, objs):
    """Page object numbers in document order, walking the page tree."""
    m = re.search(rb"/Root\s+(\d+)\s+0\s+R", data)
    if not m:
        return []
    catalog = objs.get(int(m.group(1)), b"")
    pm = re.search(rb"/Pages\s+(\d+)\s+0\s+R", catalog)
    if not pm:
        return []
    order = []
    seen = set()

    def walk(num):
        if num in seen:
            return
        seen.add(num)
        body = objs.get(num, b"")
        if re.search(rb"/Type\s*/Page[^s]", body):
            order.append(num)
            return
        kids = re.search(rb"/Kids\s*\[([^\]]*)\]", body)
        if kids:
            for ref in re.findall(rb"(\d+)\s+0\s+R", kids.group(1)):
                walk(int(ref))

    walk(int(pm.group(1)))
    return order


def decode_title(body):
    m = re.search(rb"/Title\s*(?:<([0-9A-Fa-f]+)>|\((.*?)\))", body, re.S)
    if not m:
        return None
    if m.group(1):
        raw = bytes.fromhex(m.group(1).decode("ascii"))
        if raw.startswith(b"\xfe\xff"):
            return raw[2:].decode("utf-16-be", "replace")
        return raw.decode("latin-1", "replace")
    s = m.group(2)
    out = bytearray()
    i = 0
    while i < len(s):
        if s[i : i + 1] == b"\\" and i + 1 < len(s):
            nxt = s[i + 1 : i + 2]
            mapping = {b"n": b"\n", b"r": b"\r", b"t": b"\t", b"b": b"\b", b"f": b"\f"}
            if nxt in mapping:
                out += mapping[nxt]
                i += 2
                continue
            if nxt.isdigit():
                out.append(int(s[i + 1 : i + 4], 8) & 0xFF)
                i += 4
                continue
            out += nxt
            i += 2
            continue
        out += s[i : i + 1]
        i += 1
    return out.decode("latin-1", "replace")


def outline_entries(objs):
    """(title, page_ref, y) for every outline entry."""
    entries = []
    for num, body in objs.items():
        if b"/Title" not in body:
            continue
        title = decode_title(body)
        dest = re.search(rb"/Dest\s*\[\s*(\d+)\s+0\s+R\s*(?:/XYZ\s+([-\d.]+)\s+([-\d.]+))?", body)
        if title is None or dest is None:
            continue
        y = float(dest.group(3)) if dest.group(3) else 0.0
        entries.append((title, int(dest.group(1)), y))
    return entries


def normalise(text):
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.lower()
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def markdown_headings(md):
    out = []
    fenced = False
    for line in md.splitlines():
        if line.strip().startswith("```"):
            fenced = not fenced
            continue
        if fenced:
            continue
        m = re.match(r"^(#{1,3})\s+(.*)$", line)
        if m:
            text = re.sub(r"\*\*|`", "", m.group(2).strip())
            out.append((len(m.group(1)), text))
    return out


def main():
    md_path, pdf_path = sys.argv[1], sys.argv[2]
    md = open(md_path, encoding="utf-8").read()
    data = open(pdf_path, "rb").read()
    objs = load_objects(data)
    refs = page_order(data, objs)
    page_index = {ref: i + 1 for i, ref in enumerate(refs)}
    entries = outline_entries(objs)

    # Document order: by page, then top of page first (PDF y grows upward).
    entries.sort(key=lambda e: (page_index.get(e[1], 0), -e[2]))

    headings = markdown_headings(md)
    aligned = {}
    oi = 0
    for level, text in headings:
        want = normalise(text)
        for j in range(oi, len(entries)):
            if normalise(entries[j][0]) == want:
                page = page_index.get(entries[j][1])
                if page:
                    aligned[text] = (level, page)
                    oi = j + 1
                break

    for level, text in headings:
        if text in aligned:
            print(f"{level}\t{aligned[text][1]}\t{text}")


if __name__ == "__main__":
    main()
