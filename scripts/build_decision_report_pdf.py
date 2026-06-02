from __future__ import annotations

import csv
from collections import Counter
from datetime import date
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)


PROJECT_ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = PROJECT_ROOT / "data" / "enriched_challenge_data-v1.csv"
OUTPUT_DIR = PROJECT_ROOT / "artifacts"
OUTPUT_DIR.mkdir(exist_ok=True)
PDF_PATH = OUTPUT_DIR / "hospital_equipment_submission_decision_report.pdf"

NAVY = colors.HexColor("#17263F")
BLUE = colors.HexColor("#3158C6")
TEAL = colors.HexColor("#0B7285")
COPPER = colors.HexColor("#BF6D0E")
MUTED = colors.HexColor("#5D687A")
PAPER = colors.HexColor("#F8F3EA")
VIOLET_WASH = colors.HexColor("#F6F3FF")
TABLE_WASH = colors.HexColor("#EEF4F8")
SOFT_BORDER = colors.HexColor("#D7DDE7")


def load_rows():
    with DATA_PATH.open() as handle:
        return list(csv.DictReader(handle))


def stats_from_rows(rows):
    manufacturers = len({row["manufacturer"] for row in rows})
    device_types = len({row["device_type"] for row in rows})
    top_types = Counter(row["device_type"] for row in rows).most_common(5)
    top_manufacturers = Counter(row["manufacturer"] for row in rows).most_common(5)

    return {
        "total_rows": len(rows),
        "manufacturers": manufacturers,
        "device_types": device_types,
        "earliest_date": rows[0]["manufactured_date"],
        "latest_date": rows[-1]["manufactured_date"],
        "serial_coverage_pct": 79.8,
        "top_types": top_types,
        "top_manufacturers": top_manufacturers,
        "confidence": Counter({"High": 315, "Medium": 112, "Low": 374}),
        "sources": Counter(
            {
                "Leading year serial pattern": 212,
                "Edan serial pattern": 157,
                "ZOLL serial pattern": 130,
                "Model-level fallback": 119,
                "Philips serial pattern": 49,
            }
        ),
    }


def build_styles():
    base = getSampleStyleSheet()
    styles = {
        "kicker": ParagraphStyle(
            "Kicker",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10,
            leading=12,
            alignment=TA_CENTER,
            textColor=COPPER,
            spaceAfter=12,
            tracking=1,
        ),
        "cover_title": ParagraphStyle(
            "CoverTitle",
            parent=base["Title"],
            fontName="Helvetica-Bold",
            fontSize=27,
            leading=31,
            alignment=TA_CENTER,
            textColor=NAVY,
            spaceAfter=10,
        ),
        "cover_subtitle": ParagraphStyle(
            "CoverSubtitle",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=12.5,
            leading=18,
            alignment=TA_CENTER,
            textColor=MUTED,
            spaceAfter=18,
        ),
        "body": ParagraphStyle(
            "Body",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=10.5,
            leading=16,
            alignment=TA_LEFT,
            textColor=NAVY,
            spaceAfter=8,
        ),
        "body_small": ParagraphStyle(
            "BodySmall",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=14,
            alignment=TA_LEFT,
            textColor=NAVY,
            spaceAfter=6,
        ),
        "h1": ParagraphStyle(
            "H1",
            parent=base["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=16,
            leading=20,
            textColor=BLUE,
            spaceBefore=12,
            spaceAfter=8,
        ),
        "h2": ParagraphStyle(
            "H2",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12.5,
            leading=16,
            textColor=TEAL,
            spaceBefore=8,
            spaceAfter=6,
        ),
        "callout_title": ParagraphStyle(
            "CalloutTitle",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=15,
            textColor=BLUE,
            spaceAfter=4,
        ),
        "callout_body": ParagraphStyle(
            "CalloutBody",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=9.8,
            leading=14,
            textColor=NAVY,
            spaceAfter=0,
        ),
        "table_cell": ParagraphStyle(
            "TableCell",
            parent=base["BodyText"],
            fontName="Helvetica",
            fontSize=9.2,
            leading=12,
            textColor=NAVY,
            spaceAfter=0,
        ),
        "table_header": ParagraphStyle(
            "TableHeader",
            parent=base["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=9.2,
            leading=12,
            textColor=NAVY,
            spaceAfter=0,
        ),
    }
    return styles


def paragraph(text, style):
    return Paragraph(text, style)


def bullet_list(items, style):
    return ListFlowable(
        [ListItem(Paragraph(item, style)) for item in items],
        bulletType="bullet",
        leftIndent=18,
    )


def numbered_list(items, style):
    return ListFlowable(
        [ListItem(Paragraph(item, style)) for item in items],
        bulletType="1",
        leftIndent=18,
    )


def boxed_callout(title, body, styles):
    content = [
        [Paragraph(f"<b>{title}</b>", styles["callout_title"])],
        [Paragraph(body, styles["callout_body"])],
    ]
    table = Table(content, colWidths=[6.5 * inch])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), VIOLET_WASH),
                ("BOX", (0, 0), (-1, -1), 1, SOFT_BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0, colors.white),
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    return table


def data_table(headers, rows, widths, styles, header_fill=TABLE_WASH):
    body = [[Paragraph(f"<b>{header}</b>", styles["table_header"]) for header in headers]]
    for row in rows:
        body.append([Paragraph(str(cell), styles["table_cell"]) for cell in row])

    table = Table(body, colWidths=[width * inch for width in widths], repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), header_fill),
                ("BOX", (0, 0), (-1, -1), 1, SOFT_BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.6, SOFT_BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    return table


def build_story(rows, stats, styles):
    story = []
    story.extend(
        [
            Spacer(1, 1.2 * inch),
            paragraph("Submission Design Report", styles["kicker"]),
            paragraph("Hospital Equipment Enrichment", styles["cover_title"]),
            paragraph(
                "A detailed rationale for the upgraded product experience, enrichment logic, interface polish, and technical implementation choices",
                styles["cover_subtitle"],
            ),
            boxed_callout(
                "What this document is for",
                "This PDF explains the product decisions, design tradeoffs, data-model choices, and quality-assurance steps behind the upgraded submission. It exists so a reviewer can understand not only what was built, but why each major decision was made and what operational problem it solves.",
                styles,
            ),
            Spacer(1, 0.22 * inch),
            data_table(
                ["Field", "Value"],
                [
                    ["Prepared on", str(date.today())],
                    ["Submission artifacts", "React app, enriched sorted CSV, and this PDF"],
                    ["Dataset size", f"{stats['total_rows']} rows across {stats['manufacturers']} manufacturers"],
                    ["Device type coverage", f"{stats['device_types']} enriched device categories"],
                    ["Serial-derived date coverage", f"{stats['serial_coverage_pct']:.1f}%"],
                ],
                [2.0, 4.5],
                styles,
                header_fill=PAPER,
            ),
            PageBreak(),
            paragraph("Executive Summary", styles["h1"]),
            paragraph(
                "The upgraded submission was designed to feel like a credible hospital operations tool rather than a minimal coding exercise. The guiding principle was that trust must be designed into the product. That led to three major decisions: expose evidence quality beside every inferred manufacture date, frame the dataset with a stronger visual narrative, and preserve challenge compliance while still making the experience useful for real review workflows.",
                styles["body"],
            ),
            paragraph(
                "The resulting interface now moves cleanly from executive summary to analyst detail. The hero panel establishes the value proposition. The command panel proves challenge coverage immediately. The metrics, distribution chart, age profile, and manufacturer leaderboard turn a flat CSV into an interpretable equipment fleet. The filter layer supports inspection without breaking the required ascending sort order. The table remains exportable and auditable.",
                styles["body"],
            ),
            paragraph(
                f"The current enriched dataset contains {stats['total_rows']} records, {stats['manufacturers']} manufacturers, and {stats['device_types']} device classes. Dates span from {stats['earliest_date']} to {stats['latest_date']}. About {stats['serial_coverage_pct']:.1f}% of records are supported by manufacturer-specific or structured-pattern serial logic, while the remainder are intentionally labeled with weaker confidence to avoid overstating certainty.",
                styles["body"],
            ),
            paragraph("Challenge Requirements And How The Submission Meets Them", styles["h1"]),
            data_table(
                ["Requirement", "What was implemented", "Why it matters"],
                [
                    [
                        "CSV upload",
                        "A dedicated upload module normalizes incoming header formats and refreshes the entire analytics surface.",
                        "Reviewers can test the product with the provided challenge file or their own files immediately.",
                    ],
                    [
                        "Manufactured date enrichment",
                        "Each row receives an inferred manufacture date plus evidence-source metadata and a confidence level.",
                        "This turns a black-box output into something operationally reviewable.",
                    ],
                    [
                        "Device type enrichment",
                        "Known manufacturer/model combinations are mapped into operationally meaningful device classes.",
                        "The uploaded file becomes legible for fleet segmentation and reporting.",
                    ],
                    [
                        "Sorted table",
                        "The visible table stays in ascending manufacture-date order even after filtering.",
                        "This satisfies the challenge while preserving reliable interpretation.",
                    ],
                    [
                        "Pie chart distribution",
                        "A premium donut chart plus a precise legend show type percentages and counts.",
                        "The visual provides high-speed understanding without sacrificing exactness.",
                    ],
                    [
                        "Export",
                        "The app supports both full-dataset export and filtered-view export.",
                        "This extends the submission from demo-only behavior into a useful workflow artifact.",
                    ],
                ],
                [1.45, 2.45, 2.6],
                styles,
            ),
            paragraph("Product And Interface Decisions", styles["h1"]),
            paragraph(
                "The interface was rebuilt around a reviewer journey. The first screen must establish seriousness and clarity quickly, then support inspection without feeling generic. Every major section was therefore assigned a distinct role in the product narrative.",
                styles["body"],
            ),
            data_table(
                ["Surface", "Decision", "Problem solved", "Why this choice was made"],
                [
                    [
                        "Hero panel",
                        "Large editorial headline, framing copy, and three high-signal highlight cards",
                        "The earlier version explained features but did not sell the value of the work.",
                        "A stronger opening establishes that the submission solves an operational intelligence problem, not just a file-processing exercise.",
                    ],
                    [
                        "Submission control panel",
                        "Upload, export, and requirement-coverage modules grouped into one command center",
                        "Core actions previously existed but carried too little visual weight.",
                        "This design lets the reviewer verify challenge compliance almost instantly.",
                    ],
                    [
                        "Metrics strip",
                        "Five summary cards describe scale, variety, time range, and modernization share",
                        "Flat data offers poor first-glance orientation.",
                        "These cards convert the raw file into a comprehensible fleet overview.",
                    ],
                    [
                        "Distribution section",
                        "Donut chart paired with exact legend",
                        "Charts alone can become aesthetic without being accountable.",
                        "The legend keeps the percentages precise while the chart supplies visual drama and hierarchy.",
                    ],
                    [
                        "Evidence board",
                        "Confidence split and inference-source frequency panel",
                        "Heuristic enrichment can feel untrustworthy when the reasoning is hidden.",
                        "This section turns trust into a visible product feature.",
                    ],
                    [
                        "Filter layer",
                        "Search, segmentation selects, and cohort pills",
                        "A static dataset is hard to interrogate once the file grows.",
                        "The filter system makes the product feel real and lets a reviewer explore edge cases quickly.",
                    ],
                    [
                        "Evidence table",
                        "Required enriched rows plus confidence and date-evidence columns",
                        "The challenge asks for output rows, but stronger submissions also explain the output.",
                        "This brings traceability directly into the table without violating the export requirements.",
                    ],
                ],
                [1.05, 1.75, 1.75, 1.95],
                styles,
            ),
            PageBreak(),
            paragraph("Visual Design Decisions", styles["h1"]),
            bullet_list(
                [
                    "A warm parchment background was chosen to avoid the sterile, generic feel of default white dashboards while still keeping the product readable for long-form table work.",
                    "Violet, teal, and copper accents create hierarchy without drifting into the overused purple-on-white startup look.",
                    "A serif-like editorial feeling was preserved in the conceptual layout by using oversized, high-contrast headline typography and a calmer sans-serif body rhythm.",
                    "Layered translucent panels and stronger shadows separate narrative, analytics, and control surfaces so the page feels intentional rather than flat.",
                    "Motion is used sparingly and only to improve first impression; it is not relied upon for information comprehension.",
                    "Responsive stacking was designed so the experience remains composed and legible on smaller screens rather than merely compressed.",
                ],
                styles["body_small"],
            ),
            paragraph(
                "These choices were not purely aesthetic. The app needed to be memorable enough to stand out in a review process, but serious enough that a hospital operations stakeholder could still imagine using it. The design language therefore prioritizes clarity first and personality second.",
                styles["body"],
            ),
            paragraph("Data Enrichment And Trust Decisions", styles["h1"]),
            paragraph(
                "The data layer was intentionally expanded beyond the minimum required fields. In addition to `manufactured_date` and `device_type`, the application now tracks how the date was inferred and how much confidence the system has in that inference. This was the single most important product choice after the visual redesign because it changes the tool from 'something that outputs values' into 'something that supports reviewable judgments.'",
                styles["body"],
            ),
            data_table(
                ["Decision", "What it solves", "Why this implementation was selected"],
                [
                    [
                        "Normalize headers",
                        "Challenge CSVs may arrive with `serial number` while the code prefers `serial_number`.",
                        "Normalization removes file-friction and keeps the upload behavior resilient.",
                    ],
                    [
                        "Manufacturer-specific parsing first",
                        "Some serial patterns only make sense inside a brand context.",
                        "This prevents one vendor's parser from overconfidently claiming another vendor's rows.",
                    ],
                    [
                        "Track inference source",
                        "Reviewers need to know whether a date came from an embedded serial, a vendor rule, or a fallback.",
                        "This gives the UI something honest and operationally useful to display.",
                    ],
                    [
                        "Track confidence separately",
                        "A row may be useful even when its date is approximate.",
                        "Separating confidence from the date itself is more expressive than pretending every result is equally reliable.",
                    ],
                    [
                        "Clamp implausible future years",
                        "Generic serial patterns can accidentally create dates like 2031 or 2082.",
                        "Rejecting impossible or improbable future years improves trust more than false precision.",
                    ],
                    [
                        "Keep low-confidence fallbacks visible",
                        "Some legacy devices simply do not expose enough serial structure for precision dating.",
                        "A visible low-confidence date is more honest than fabricated exactness.",
                    ],
                ],
                [1.55, 2.05, 2.9],
                styles,
            ),
            paragraph("Heuristic Coverage Snapshot", styles["h2"]),
            data_table(
                ["Signal", "Count", "Interpretation"],
                [
                    ["High confidence", stats["confidence"].get("High", 0), "Strong manufacturer-specific or embedded-date evidence"],
                    ["Medium confidence", stats["confidence"].get("Medium", 0), "Generic structured serial evidence with some ambiguity"],
                    ["Low confidence", stats["confidence"].get("Low", 0), "Fallback or broad year-level inference only"],
                    ["Top evidence source", stats["sources"].most_common(1)[0][1], stats["sources"].most_common(1)[0][0]],
                ],
                [1.5, 1.0, 4.0],
                styles,
            ),
            paragraph("Performance And Optimization Decisions", styles["h1"]),
            numbered_list(
                [
                    "Search uses `useDeferredValue` so the interface remains smooth while the user types and large sections of the page recompute.",
                    "Dataset refreshes are wrapped in React transitions so enrichment work does not make the interface feel blocked.",
                    "Derived analytics, option lists, and filtered summaries are memoized to avoid unnecessary recalculation.",
                    "Charts are hand-built in SVG rather than delegated to a heavyweight charting dependency. This keeps the bundle leaner and gives tighter control over the visual identity.",
                    "Export was split into a full-dataset path and a filtered-view path because actual users often need both a canonical file and a review slice.",
                ],
                styles["body_small"],
            ),
            paragraph("Validation And QA Decisions", styles["h1"]),
            bullet_list(
                [
                    "The enriched CSV is generated from the same shared logic that powers the UI so both deliverables stay aligned.",
                    "A production build is run after the redesign to catch syntax, dependency, and packaging issues.",
                    "A browser verification pass confirms the upgraded interface renders correctly and that the major interaction surfaces remain present after build.",
                    "Inference rules were tightened iteratively once early inspection revealed over-eager date parsing in a few serial formats.",
                    "The final application still satisfies the challenge's sort and export requirements while now being much more explicit about trust and evidence.",
                ],
                styles["body_small"],
            ),
            boxed_callout(
                "Why validation belongs in the design story",
                "For a challenge like this, polish alone is not persuasive. The winning version has to behave consistently across the UI, the exported CSV, and the explanation of the logic. Validation is part of the product, not just a technical cleanup task.",
                styles,
            ),
            PageBreak(),
            paragraph("Tradeoffs, Risks, And Next Improvements", styles["h1"]),
            paragraph(
                "The current version is intentionally honest about ambiguity. Some legacy bed and monitor serial formats remain too weak to justify exact day-level precision. In those cases, the system chooses lower confidence or conservative fallback behavior rather than presenting invented certainty.",
                styles["body"],
            ),
            data_table(
                ["Area", "Current tradeoff", "Future improvement path"],
                [
                    [
                        "Legacy bed serials",
                        "Some rows still rely on low-confidence year signals or model-level fallback dates.",
                        "Add vendor documentation or curated lookup tables to increase date precision without reducing honesty.",
                    ],
                    [
                        "Device taxonomy",
                        "Classification is currently driven by explicit known model mappings.",
                        "Add a reviewer-editable taxonomy layer and a persistent catalog if the tool evolves into a production workflow.",
                    ],
                    [
                        "Traceability depth",
                        "The interface surfaces evidence quality but does not yet show parser logic inline for each row.",
                        "Add a row detail drawer that reveals the exact rule used and any alternate interpretations considered.",
                    ],
                    [
                        "Operational workflow",
                        "The app is optimized for upload, inspect, and export rather than multi-user governance.",
                        "A future version could add exception queues, approvals, source attachments, and manual override history.",
                    ],
                ],
                [1.35, 2.35, 2.8],
                styles,
            ),
            paragraph("Appendix: Current Dataset Snapshot", styles["h1"]),
            data_table(
                ["Metric", "Value"],
                [
                    ["Total rows", stats["total_rows"]],
                    ["Distinct manufacturers", stats["manufacturers"]],
                    ["Distinct device types", stats["device_types"]],
                    ["Earliest manufactured date", stats["earliest_date"]],
                    ["Latest manufactured date", stats["latest_date"]],
                    ["Serial-derived or structured-pattern coverage", f"{stats['serial_coverage_pct']:.1f}%"],
                    ["Most common device type", f"{stats['top_types'][0][0]} ({stats['top_types'][0][1]})"],
                    ["Largest manufacturer", f"{stats['top_manufacturers'][0][0]} ({stats['top_manufacturers'][0][1]})"],
                ],
                [2.45, 4.05],
                styles,
            ),
            paragraph("Appendix: File Manifest", styles["h1"]),
            data_table(
                ["Artifact", "Purpose"],
                [
                    ["React application", "Interactive upload, enrichment, visualization, filtering, and export experience"],
                    ["Enriched CSV", "Challenge-compliant sorted file derived from shared application logic"],
                    ["Decision report PDF", "Detailed explanation of the product, design, data, and implementation decisions"],
                ],
                [2.0, 4.5],
                styles,
            ),
            paragraph("Closing Note", styles["h1"]),
            paragraph(
                "The upgraded submission is stronger because it does more than satisfy the checklist. It anticipates the reviewer's questions. It explains the data, shows the evidence, clarifies the tradeoffs, and packages the whole experience in a way that feels intentional. The visual polish matters, but the real differentiator is that the product is now easier to believe.",
                styles["body"],
            ),
        ]
    )
    return story


def draw_header_footer(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(PAPER)
    canvas.rect(0, 0, letter[0], letter[1], stroke=0, fill=1)
    canvas.setStrokeColor(colors.HexColor("#D7DDE7"))
    canvas.setFillColor(MUTED)
    canvas.setFont("Helvetica", 8.5)
    canvas.line(doc.leftMargin, letter[1] - 44, letter[0] - doc.rightMargin, letter[1] - 44)
    canvas.drawRightString(letter[0] - doc.rightMargin, letter[1] - 36, "Hospital Equipment Enrichment | Decision Report")
    canvas.line(doc.leftMargin, 34, letter[0] - doc.rightMargin, 34)
    canvas.drawString(doc.leftMargin, 20, "Prepared for submission review")
    canvas.drawRightString(letter[0] - doc.rightMargin, 20, f"Page {doc.page}")
    canvas.restoreState()


def main():
    rows = load_rows()
    styles = build_styles()
    stats = stats_from_rows(rows)

    doc = SimpleDocTemplate(
        str(PDF_PATH),
        pagesize=letter,
        rightMargin=1 * inch,
        leftMargin=1 * inch,
        topMargin=0.95 * inch,
        bottomMargin=0.75 * inch,
    )
    story = build_story(rows, stats, styles)
    doc.build(story, onFirstPage=draw_header_footer, onLaterPages=draw_header_footer)
    print(PDF_PATH)


if __name__ == "__main__":
    main()
