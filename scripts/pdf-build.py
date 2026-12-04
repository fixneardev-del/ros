#!/usr/bin/env python3
"""
Regenerate docs/user-guide.pdf with a page-numbered Contents section.

Strategy: the PDF's outline tree records a destination (page + y) for every
heading, so we can read back where each heading landed. We then write those
page numbers into a Contents table in the markdown and re-render. Adding the
Contents table shifts the page numbers, so we iterate until they stop moving.

  pdf-build.py <markdown.md> <pdf.out>
"""
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
EXTRACT = os.path.join(HERE, "pdf-contents.py")
PDF_BIN = os.environ.get(
    "MAKE_PDF_BIN",
    os.path.expanduser("~/.claude/skills/gstack/make-pdf/dist/pdf"),
)

MARKER_START = "<!-- contents:start -->"
MARKER_END = "<!-- contents:end -->"
SELF_HEADING = "Contents"


def extract(md_path, pdf_path):
    out = subprocess.run(
        [sys.executable, EXTRACT, md_path, pdf_path],
        capture_output=True, text=True, check=True,
    ).stdout
    rows = []
    for line in out.splitlines():
        level, page, text = line.split("\t", 2)
        rows.append((int(level), int(page), text))
    return rows


def build_block(rows):
    lines = [
        MARKER_START,
        "<!-- Generated. Page numbers come from the PDF outline tree and are",
        "     refreshed by scripts/pdf-build.py whenever this file changes. -->",
        "",
        "## Contents",
        "",
        "| Section | Page |",
        "|---|---|",
    ]
    for level, page, text in rows:
        if text == SELF_HEADING or level == 1:
            continue
        label = text.replace("|", "\\|")
        if level >= 3:
            label = "— " + label
        lines.append(f"| {label} | {page} |")
    lines.append("")
    lines.append(MARKER_END)
    return "\n".join(lines)


def splice(md, block):
    if MARKER_START in md:
        return re.sub(
            re.escape(MARKER_START) + r".*?" + re.escape(MARKER_END),
            lambda _: block,
            md,
            flags=re.S,
        )
    anchor = "\n## 1. The five roles at a glance\n"
    if anchor not in md:
        raise SystemExit("anchor heading not found")
    return md.replace(anchor, "\n" + block + "\n" + anchor, 1)


def render(md_path, pdf_path):
    # Chromium ignores CSS @page margin boxes, so the tool's own page-number
    # rule never lands on the page. Chromium's native footer template is the
    # only thing that actually renders "N of M".
    footer = (
        '<div style="font-size:9pt; font-family:Helvetica,Arial,sans-serif;'
        ' color:#666; width:100%; text-align:center;">'
        '<span class="pageNumber"></span> of <span class="totalPages"></span>'
        "</div>"
    )
    subprocess.run(
        [PDF_BIN, "generate", "--cover", "--outline",
         "--footer-template", footer,
         "--author", "Oladimeji",
         "--title", "Repairs and Other Services — User Guide",
         md_path, pdf_path],
        check=True,
        capture_output=True,
    )


def main():
    md_path, pdf_path = sys.argv[1], sys.argv[2]
    original = open(md_path, encoding="utf-8").read()

    previous = None
    for attempt in range(1, 7):
        rows = extract(md_path, pdf_path)
        current = [(lvl, pg, t) for lvl, pg, t in rows]
        if previous is not None and current == previous:
            print(f"stable after {attempt - 1} iteration(s); {len(rows)} headings")
            return 0
        previous = current
        block = build_block(rows)
        md = splice(open(md_path, encoding="utf-8").read(), block)
        open(md_path, "w", encoding="utf-8").write(md)
        render(md_path, pdf_path)
        print(f"iteration {attempt}: wrote {len(rows)} contents rows, re-rendered")

    print("WARNING: contents did not stabilise", file=sys.stderr)
    return 1


if __name__ == "__main__":
    sys.exit(main())
