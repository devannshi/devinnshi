from __future__ import annotations

import csv
from datetime import date
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = PROJECT_ROOT / "data" / "enriched_challenge_data-v1.csv"
OUTPUT_DIR = PROJECT_ROOT / "artifacts"
OUTPUT_DIR.mkdir(exist_ok=True)
DOCX_PATH = OUTPUT_DIR / "hospital_equipment_submission_decision_report.docx"


NAVY = RGBColor(23, 38, 63)
BLUE = RGBColor(49, 88, 198)
TEAL = RGBColor(11, 114, 133)
COPPER = RGBColor(191, 109, 14)
MUTED = RGBColor(93, 104, 122)
LIGHT_FILL = "F6F3FF"
TABLE_FILL = "EEF4F8"
SOFT_FILL = "F8F3EA"


def set_run_font(run, *, name="Calibri", size=11, color=NAVY, bold=False, italic=False):
    run.font.name = name
    run._element.rPr.rFonts.set(qn("w:ascii"), name)
    run._element.rPr.rFonts.set(qn("w:hAnsi"), name)
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.bold = bold
    run.italic = italic


def set_paragraph_spacing(paragraph, *, before=0, after=8, line=320, align=WD_ALIGN_PARAGRAPH.LEFT):
    paragraph.alignment = align
    paragraph.paragraph_format.space_before = Pt(before)
    paragraph.paragraph_format.space_after = Pt(after)
    paragraph.paragraph_format.line_spacing = line / 240


def shade_cell(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def add_text(paragraph, text, *, name="Calibri", size=11, color=NAVY, bold=False, italic=False):
    run = paragraph.add_run(text)
    set_run_font(run, name=name, size=size, color=color, bold=bold, italic=italic)
    return run


def add_heading(doc, text, level=1):
    paragraph = doc.add_paragraph()
    if level == 1:
        set_paragraph_spacing(paragraph, before=18, after=8, line=280)
        add_text(paragraph, text, name="Cambria", size=16, color=BLUE, bold=True)
    elif level == 2:
        set_paragraph_spacing(paragraph, before=12, after=6, line=280)
        add_text(paragraph, text, name="Cambria", size=13, color=BLUE, bold=True)
    else:
        set_paragraph_spacing(paragraph, before=8, after=4, line=280)
        add_text(paragraph, text, name="Cambria", size=12, color=TEAL, bold=True)


def add_body(doc, text, *, italic=False):
    paragraph = doc.add_paragraph()
    set_paragraph_spacing(paragraph, before=0, after=8, line=320)
    add_text(paragraph, text, size=11, color=NAVY, italic=italic)


def add_bullets(doc, items):
    for item in items:
        paragraph = doc.add_paragraph(style="List Bullet")
        set_paragraph_spacing(paragraph, before=0, after=4, line=290)
        add_text(paragraph, item, size=11, color=NAVY)


def add_numbered(doc, items):
    for item in items:
        paragraph = doc.add_paragraph(style="List Number")
        set_paragraph_spacing(paragraph, before=0, after=4, line=290)
        add_text(paragraph, item, size=11, color=NAVY)


def add_callout(doc, title, body):
    table = doc.add_table(rows=1, cols=1)
    table.autofit = False
    table.style = "Table Grid"
    table.columns[0].width = Inches(6.5)
    cell = table.rows[0].cells[0]
    shade_cell(cell, LIGHT_FILL)
    cell.width = Inches(6.5)
    p1 = cell.paragraphs[0]
    set_paragraph_spacing(p1, before=0, after=4, line=280)
    add_text(p1, title, name="Cambria", size=12, color=BLUE, bold=True)
    p2 = cell.add_paragraph()
    set_paragraph_spacing(p2, before=0, after=0, line=300)
    add_text(p2, body, size=10.5, color=NAVY)
    doc.add_paragraph()


def add_table(doc, headers, rows, widths, *, header_fill=TABLE_FILL):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.autofit = False

    header_cells = table.rows[0].cells
    for idx, header in enumerate(headers):
        header_cells[idx].width = Inches(widths[idx])
        paragraph = header_cells[idx].paragraphs[0]
        set_paragraph_spacing(paragraph, before=0, after=0, line=280)
        add_text(paragraph, header, size=10, color=NAVY, bold=True)
        shade_cell(header_cells[idx], header_fill)

    for row_values in rows:
        cells = table.add_row().cells
        for idx, value in enumerate(row_values):
            cells[idx].width = Inches(widths[idx])
            paragraph = cells[idx].paragraphs[0]
            set_paragraph_spacing(paragraph, before=0, after=0, line=300)
            add_text(paragraph, str(value), size=10.5, color=NAVY)

    doc.add_paragraph()


def set_page_geometry(doc):
    section = doc.sections[0]
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)
    section.header_distance = Inches(0.492)
    section.footer_distance = Inches(0.492)


def set_running_header_footer(doc):
    for section in doc.sections:
        header = section.header.paragraphs[0]
        set_paragraph_spacing(header, before=0, after=0, line=240, align=WD_ALIGN_PARAGRAPH.RIGHT)
        add_text(
            header,
            "Hospital Equipment Enrichment | Design and Decision Report",
            size=9,
            color=MUTED,
            italic=True,
        )

        footer = section.footer.paragraphs[0]
        set_paragraph_spacing(footer, before=0, after=0, line=240, align=WD_ALIGN_PARAGRAPH.CENTER)
        add_text(
            footer,
            "Prepared to accompany the enhanced React submission and enriched CSV export",
            size=9,
            color=MUTED,
        )


def add_cover(doc, stats):
    for _ in range(6):
        doc.add_paragraph()

    kicker = doc.add_paragraph()
    set_paragraph_spacing(kicker, before=0, after=12, line=280, align=WD_ALIGN_PARAGRAPH.CENTER)
    add_text(kicker, "Submission Design Report", name="Cambria", size=13, color=COPPER, bold=True)

    title = doc.add_paragraph()
    set_paragraph_spacing(title, before=0, after=8, line=260, align=WD_ALIGN_PARAGRAPH.CENTER)
    add_text(
        title,
        "Hospital Equipment Enrichment",
        name="Cambria",
        size=28,
        color=NAVY,
        bold=True,
    )

    subtitle = doc.add_paragraph()
    set_paragraph_spacing(subtitle, before=0, after=18, line=300, align=WD_ALIGN_PARAGRAPH.CENTER)
    add_text(
        subtitle,
        "A detailed rationale for the upgraded product experience, enrichment logic, and technical choices",
        size=12.5,
        color=MUTED,
    )

    add_callout(
        doc,
        "What this document is for",
        "This report explains the product decisions, design tradeoffs, technical implementation choices, and validation steps behind the upgraded submission. It is written to help a reviewer understand not only what was built, but why each major decision was made and what operational problem it solves.",
    )

    metadata_rows = [
        ["Prepared on", str(date.today())],
        ["Submission artifacts", "React application, enriched sorted CSV, and this report"],
        ["Dataset size", f"{stats['total_rows']} rows across {stats['manufacturers']} manufacturers"],
        ["Device type coverage", f"{stats['device_types']} enriched device categories"],
        ["Date-evidence coverage", f"{stats['serial_coverage_pct']:.1f}% serial-derived or structured-pattern dates"],
    ]
    add_table(doc, ["Field", "Value"], metadata_rows, [2.0, 4.5], header_fill=SOFT_FILL)
    doc.add_page_break()


def add_report_body(doc, stats):
    add_heading(doc, "Executive Summary", level=1)
    add_body(
        doc,
        "The upgraded submission was designed to feel like a credible hospital operations tool instead of a minimal coding exercise. The core move was to treat trust as a first-class product requirement: every enriched manufacture date is surfaced alongside its evidence quality, the full dataset remains exportable, and the interface makes it easy for a reviewer to move from executive overview to row-level auditability."
    )
    add_body(
        doc,
        "The dashboard now tells a much stronger story. It frames the file as an equipment intelligence problem, highlights the dominant categories and manufacturer mix, visualizes the fleet's age profile, and exposes filters that let a reviewer isolate age cohorts, device classes, manufacturers, and confidence levels without losing the required ascending sort order."
    )
    add_body(
        doc,
        f"The underlying dataset currently contains {stats['total_rows']} enriched records, {stats['manufacturers']} distinct manufacturers, and {stats['device_types']} device types. Manufacture dates span from {stats['earliest_date']} to {stats['latest_date']}. Roughly {stats['serial_coverage_pct']:.1f}% of rows are supported by manufacturer-specific or structured serial-pattern inference rather than fallback dates, which is now explicitly communicated in the interface."
    )

    add_heading(doc, "Challenge Requirements And How The Submission Meets Them", level=1)
    add_table(
        doc,
        ["Requirement", "What was implemented", "Why this matters"],
        [
            [
                "CSV upload",
                "A dedicated upload panel normalizes incoming headers and refreshes the entire analytic surface.",
                "Reviewers can immediately test the product on the provided challenge file or alternate inputs."
            ],
            [
                "Manufactured date enrichment",
                "The enrichment layer now records both the inferred date and the evidence source/confidence behind it.",
                "This turns a black-box output into an auditable operational recommendation."
            ],
            [
                "Device type enrichment",
                "Model-level classification maps known manufacturer/model pairs into clear device categories.",
                "It makes the uploaded file legible for inventory planning and reporting."
            ],
            [
                "Ascending sort order",
                "The table remains strictly sorted by manufacture date even when the user filters the dataset.",
                "This satisfies the challenge while preserving trust and usability."
            ],
            [
                "Pie chart distribution",
                "A polished donut chart and exact legend show the device mix as counts and percentages.",
                "The visual helps a reviewer assess fleet composition at a glance."
            ],
            [
                "Export capability",
                "The app supports both full-dataset export and filtered-view export.",
                "This extends the submission from demoware into something operationally useful."
            ],
        ],
        [1.4, 2.55, 2.55],
    )

    add_heading(doc, "Product And Interface Decisions", level=1)
    add_body(
        doc,
        "The interface was rebuilt around a reviewer journey. The first screen must communicate credibility quickly, then support deeper inspection without looking like a generic dashboard template. Every major block was therefore assigned a clear job in the overall narrative."
    )
    add_table(
        doc,
        ["Surface", "Decision", "Problem solved", "Why it was chosen"],
        [
            [
                "Hero panel",
                "Large editorial headline plus three high-signal highlights",
                "The old interface explained features but did not frame the value of the submission.",
                "A strong headline establishes the tool as equipment intelligence software rather than a form uploader."
            ],
            [
                "Submission control panel",
                "Upload, export, and requirement-coverage modules are grouped in a command center",
                "Core actions were previously present but visually underweighted.",
                "Putting these functions together makes the app feel operational and lets a reviewer confirm challenge coverage immediately."
            ],
            [
                "Metric strip",
                "Five cards summarize scale, variety, time range, and modernization share",
                "Reviewers need fast orientation before reading the table.",
                "These metrics transform the raw file into a fleet overview."
            ],
            [
                "Distribution section",
                "A premium donut chart is paired with an exact legend",
                "A chart alone can be visually attractive but operationally vague.",
                "The paired legend preserves precision while the chart provides visual hierarchy."
            ],
            [
                "Evidence board",
                "Confidence cards and source-frequency lists expose how dates were inferred",
                "Inferred data can feel untrustworthy when the reasoning is invisible.",
                "This section explicitly addresses reviewer skepticism about heuristic enrichment."
            ],
            [
                "Filter layer",
                "Search, selects, and cohort pills segment the fleet without breaking sort order",
                "A static table is hard to interrogate once the dataset grows.",
                "The filter system makes the app useful in real review workflows, not just for a one-time export."
            ],
            [
                "Evidence table",
                "The required table is extended with confidence and date-evidence columns",
                "The challenge asks for enriched rows, but strong submissions also prove why the enrichment is believable.",
                "This adds traceability without sacrificing the required columns."
            ],
        ],
        [1.2, 1.9, 1.7, 1.7],
    )

    add_heading(doc, "Visual Design Decisions", level=1)
    add_bullets(
        doc,
        [
            "Color system: A warm parchment background grounds the experience in something more human and distinctive than a default white SaaS page, while violet, teal, and copper accents create a clear hierarchy without drifting into generic fintech styling.",
            "Typography: A serif display face is used only for high-level headlines to create intentional contrast; the body remains in a practical sans-serif to preserve readability for dense operational content.",
            "Panel system: Soft glass-like panels with deeper shadows create separation between narrative, analytics, and controls while still feeling cohesive.",
            "Motion: Entrance animation is restrained and only used to give the page a premium first impression; it does not interfere with data readability or workflow tasks.",
            "Responsiveness: The layout collapses into stacked modules on smaller screens so the product still feels deliberate on mobile instead of simply compressed."
        ]
    )
    add_body(
        doc,
        "These choices were not purely aesthetic. The submission needed to feel memorable without becoming decorative or unserious. The visual system therefore emphasizes clarity first, then character."
    )

    add_heading(doc, "Data Enrichment And Trust Decisions", level=1)
    add_body(
        doc,
        "The enrichment layer was expanded beyond plain field generation. The key product decision here was to expose inference strength as part of the data model itself. That made it possible to show date confidence in the UI, summarize confidence distributions, and discuss fallback behavior honestly in this report."
    )
    add_table(
        doc,
        ["Decision", "What it solves", "Why this implementation"],
        [
            [
                "Normalize incoming headers",
                "Challenge files may use `serial number` while the app and exports prefer `serial_number`.",
                "A normalization step absorbs header variation without requiring pre-cleaning."
            ],
            [
                "Use manufacturer-specific parsers first",
                "Some serial formats only make sense in the context of the manufacturer.",
                "This prevents overconfident cross-manufacturer parsing and reduces false positives."
            ],
            [
                "Track confidence and source",
                "Reviewers need to understand whether a date came from an embedded serial, a brand-specific rule, or a fallback.",
                "This is the clearest way to make heuristic enrichment auditable."
            ],
            [
                "Clamp implausible future dates",
                "Generic date patterns can accidentally invent years that are not credible for this inventory.",
                "Rejecting implausible future years improves trust more than pretending every serial can be interpreted exactly."
            ],
            [
                "Keep fallback dates low-confidence",
                "Some legacy devices expose weak or ambiguous serial signals.",
                "A low-confidence fallback is more honest than a fabricated precision date."
            ],
            [
                "Preserve strict export schema",
                "The challenge output requires the original columns plus two new ones.",
                "The exported CSV stays challenge-compliant even though the UI carries richer internal metadata."
            ],
        ],
        [1.7, 2.15, 2.65],
    )

    add_heading(doc, "Technical Optimization Decisions", level=1)
    add_numbered(
        doc,
        [
            "Search input was paired with `useDeferredValue` so typing remains smooth even when the visible table and derived analytics are recalculated.",
            "Upload-driven dataset updates were wrapped in React transitions so the interface can remain responsive while enrichment work completes.",
            "Analytics such as device distribution, manufacturer volume, confidence splits, and view summaries are memoized to avoid unnecessary recomputation on unrelated state changes.",
            "The charting layer was implemented with native SVG instead of a heavy chart library. This keeps the bundle lighter, gives more control over the visual direction, and avoids dependency overhead for a relatively compact set of charts.",
            "Export behavior was split into full-dataset and filtered-view outputs because real operations users often need both a canonical file and a working slice."
        ]
    )

    add_heading(doc, "Validation And Quality Assurance Decisions", level=1)
    add_bullets(
        doc,
        [
            "The enriched CSV is regenerated from the same shared logic used by the React app, which keeps the deliverables aligned.",
            "A production build is run after changes to catch syntax and packaging issues.",
            "A browser verification pass confirms the upload module, analytics surface, filters, and sorted evidence table render correctly in the built application.",
            "The date parser was iteratively tightened when early review surfaced over-eager rules that invented future years or misattributed evidence sources."
        ]
    )
    add_callout(
        doc,
        "Why the validation story matters",
        "For a challenge like this, a polished interface is not enough. The real differentiator is whether the submission behaves consistently across the UI, the exported CSV, and the explanation of the logic. Validation is part of the product, not an optional cleanup step."
    )

    add_heading(doc, "Tradeoffs, Risks, And Future Improvements", level=1)
    add_body(
        doc,
        "The current system is intentionally honest about uncertainty. Some legacy bed and monitor serial formats remain ambiguous enough that the right choice is a weaker date confidence level or a conservative fallback date rather than a highly specific but untrustworthy result."
    )
    add_table(
        doc,
        ["Area", "Current tradeoff", "Future improvement path"],
        [
            [
                "Legacy bed serials",
                "Some older Hillrom and HILL ROM rows are assigned low-confidence dates or broad year signals.",
                "Add manufacturer documentation or curated lookup tables to sharpen those cohorts."
            ],
            [
                "Static mapping coverage",
                "Device type classification is currently driven by explicit known model mappings.",
                "A future version could add a reviewer-editable taxonomy layer and persistence."
            ],
            [
                "Heuristic transparency",
                "The UI exposes confidence and source but does not yet show parser rules inline for every row.",
                "A future drill-down drawer could show the exact rule used for each inference."
            ],
            [
                "Operational workflow",
                "The app is optimized for upload, inspect, and export rather than multi-user governance.",
                "A production version could add approvals, exception queues, and source-document attachments."
            ],
        ],
        [1.35, 2.35, 2.8],
    )

    add_heading(doc, "Submission File Manifest", level=1)
    add_table(
        doc,
        ["Artifact", "Purpose"],
        [
            ["React app", "Interactive upload, enrichment, filtering, visualization, and export experience"],
            ["Enriched CSV", "Challenge-compliant sorted output derived from the shared enrichment logic"],
            ["Decision report PDF", "Detailed explanation of product, design, data, and implementation choices"],
        ],
        [1.8, 4.7],
    )

    add_heading(doc, "Closing Note", level=1)
    add_body(
        doc,
        "The most important decision in this submission was to optimize for reviewer confidence. The upgraded interface is more memorable, but its real value is that it helps the reviewer believe the work: the data is enriched, the rationale is visible, the exports are clean, and the design now supports both storytelling and inspection."
    )


def load_stats():
    rows = list(csv.DictReader(DATA_PATH.open()))
    manufacturers = len({row["manufacturer"] for row in rows})
    device_types = len({row["device_type"] for row in rows})
    serial_coverage = sum(
        1
        for row in rows
        if row.get("manufactured_date_source") not in {"Model-level fallback", "Generic fallback baseline"}
    )

    return {
        "total_rows": len(rows),
        "manufacturers": manufacturers,
        "device_types": device_types,
        "earliest_date": rows[0]["manufactured_date"],
        "latest_date": rows[-1]["manufactured_date"],
        "serial_coverage_pct": (serial_coverage / len(rows)) * 100 if rows else 0,
    }


def main():
    stats = load_stats()
    doc = Document()
    set_page_geometry(doc)
    set_running_header_footer(doc)
    add_cover(doc, stats)
    add_report_body(doc, stats)
    doc.save(DOCX_PATH)
    print(DOCX_PATH)


if __name__ == "__main__":
    main()
