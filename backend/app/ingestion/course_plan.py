"""Read the numbered lecture table, keeping wrapped topics in their original row."""
from bisect import bisect_right
import re

import pymupdf

from app.ingestion.pdf_loader import PDFProcessingError


def _lectures(pdf):
    column = None
    lectures = {}
    for page in pdf:
        # Assessment tables also mention L1-L12. Only the lesson table has
        # adjacent "L No" and "Topics" headings on the same baseline.
        header = next(((label, topic) for label in page.search_for("L No")
                       for topic in page.search_for("Topics")
                       if label.x1 < topic.x0 and abs(label.y0 - topic.y0) < 5), None)
        if not header and not column:
            continue
        start = header[0].y1 - 1 if header else 0
        stop = min((r.y0 for phrase in ("Self Directed Learning", "Self-Directed Learning")
                    for r in page.search_for(phrase) if r.y0 > start), default=page.rect.height)
        rules = [item["rect"] for item in page.get_drawings()
                 if item["rect"].height < 2 and start <= item["rect"].y0 < stop]
        if header:
            # The rules under the topic cells also locate both column edges
            # on continuation pages that don't repeat the header.
            rule = next((r for r in sorted(rules, key=lambda r: r.y0)
                         if header[0].x1 < r.x0 < header[1].x0 and r.x1 > header[1].x1), None)
            if rule is None:
                break
            column = rule.x0, rule.x1
        left, right = column
        edges = sorted({round(r.y0, 1) for r in rules
                        if abs(r.x0 - left) < 2 and abs(r.x1 - right) < 2})
        rows = [([], []) for _ in edges[:-1]]
        for x, y, x1, y1, word, *_ in page.get_text("words", sort=True):
            row = bisect_right(edges, (y + y1) / 2) - 1
            if 0 <= row < len(rows) and (x + x1) / 2 < right:
                number, topic = rows[row]
                (number if (x + x1) / 2 < left else topic).append(word)
        for number, topic in rows:
            match = re.fullmatch(r"L?(\d+)", "".join(number), re.I)
            title = " ".join(topic).strip()
            if not match or not title or re.match(r"^(?:Tutorials?\b|\(?T\s*[-–]?\s*\d+\b)", title, re.I):
                continue
            index = int(match[1])
            if index:
                lectures[index] = f"L{index} · {title}"
        if stop < page.rect.height:
            break
    return list(lectures.values())


def lecture_lines(path):
    try:
        with pymupdf.open(path) as pdf:
            if pdf.needs_pass:
                raise PDFProcessingError("The PDF is password-protected.")
            lines = _lectures(pdf)
    except PDFProcessingError:
        raise
    except Exception as exc:
        raise PDFProcessingError("Could not read the course plan PDF.") from exc
    if not lines:
        raise PDFProcessingError("No lectures found. Choose a PDF with a numbered lesson plan table.")
    return lines
