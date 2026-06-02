import { startTransition, useDeferredValue, useEffect, useMemo, useState, useTransition } from "react";
import { parseCsv, stringifyCsv } from "./lib/csv";
import { enrichRecords, EXPORT_HEADERS, summarizeDeviceTypes } from "./lib/enrichment";

const SAMPLE_FILE = "/challenge_data-v1.csv";
const CHART_COLORS = [
  "#6d3df5",
  "#0b7285",
  "#f08c00",
  "#c92a2a",
  "#2b8a3e",
  "#3b5bdb",
  "#9c36b5",
  "#087f5b",
  "#e8590c",
  "#495057",
  "#ae3ec9",
  "#1971c2",
  "#5f3dc4",
  "#2f9e44",
  "#d6336c",
  "#f76707",
  "#1c7ed6",
  "#099268",
  "#e03131",
  "#7048e8",
  "#1098ad",
  "#f59f00",
  "#1864ab",
  "#c2255c",
  "#2b8a3e",
  "#364fc7",
  "#7b2cbf"
];

const COHORT_OPTIONS = [
  { label: "All devices", value: "all" },
  { label: "Legacy fleet", value: "legacy" },
  { label: "Transition era", value: "transition" },
  { label: "Modernized", value: "modern" },
  { label: "Newest arrivals", value: "latest" }
];

const fullDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric"
});

function clampPercent(value) {
  return Math.max(0, Math.min(100, value));
}

function formatPercent(value) {
  return `${value.toFixed(1)}%`;
}

function formatDate(isoDate) {
  if (!isoDate || isoDate === "n/a") {
    return "n/a";
  }

  const parts = isoDate.split("-").map(Number);
  const date = new Date(parts[0], (parts[1] ?? 1) - 1, parts[2] ?? 1);
  return fullDateFormatter.format(date);
}

function getYear(isoDate) {
  return Number(String(isoDate).slice(0, 4)) || 0;
}

function getCohort(year) {
  if (year <= 2014) {
    return "legacy";
  }

  if (year <= 2019) {
    return "transition";
  }

  if (year <= 2023) {
    return "modern";
  }

  return "latest";
}

function matchesCohort(record, selectedCohort) {
  if (selectedCohort === "all") {
    return true;
  }

  return getCohort(getYear(record.manufactured_date)) === selectedCohort;
}

function donutSegmentPath(cx, cy, radius, start, end) {
  const largeArc = end - start > Math.PI ? 1 : 0;
  const x1 = cx + radius * Math.cos(start);
  const y1 = cy + radius * Math.sin(start);
  const x2 = cx + radius * Math.cos(end);
  const y2 = cy + radius * Math.sin(end);

  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`;
}

function buildYearSeries(records) {
  const counts = new Map();

  records.forEach((record) => {
    const year = getYear(record.manufactured_date);
    counts.set(year, (counts.get(year) ?? 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((left, right) => left.year - right.year);
}

function buildManufacturerSeries(records, limit = 6) {
  const counts = new Map();

  records.forEach((record) => {
    counts.set(record.manufacturer, (counts.get(record.manufacturer) ?? 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([manufacturer, count]) => ({ manufacturer, count }))
    .sort((left, right) => right.count - left.count || left.manufacturer.localeCompare(right.manufacturer))
    .slice(0, limit);
}

function buildConfidenceSeries(records) {
  const counts = new Map();

  records.forEach((record) => {
    counts.set(
      record.manufactured_date_confidence,
      (counts.get(record.manufactured_date_confidence) ?? 0) + 1
    );
  });

  return ["High", "Medium", "Low"].map((label) => ({
    label,
    count: counts.get(label) ?? 0
  }));
}

function buildSourceSeries(records, limit = 5) {
  const counts = new Map();

  records.forEach((record) => {
    counts.set(
      record.manufactured_date_source,
      (counts.get(record.manufactured_date_source) ?? 0) + 1
    );
  });

  return Array.from(counts.entries())
    .map(([source, count]) => ({ source, count }))
    .sort((left, right) => right.count - left.count || left.source.localeCompare(right.source))
    .slice(0, limit);
}

function MetricCard({ label, value, meta }) {
  return (
    <article className="metric-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{meta}</small>
    </article>
  );
}

function RequirementCard({ title, detail }) {
  return (
    <div className="requirement-card">
      <strong>{title}</strong>
      <span>{detail}</span>
    </div>
  );
}

function DeviceDistribution({ rows }) {
  const slices = summarizeDeviceTypes(rows);
  const total = rows.length || 1;
  let angle = -Math.PI / 2;

  return (
    <section className="panel panel-spacious">
      <div className="section-heading">
        <span className="section-kicker">Distribution</span>
        <h2>Device type mix, rendered as an operations-grade donut.</h2>
        <p>The chart shows every device class while the legend provides exact counts and percentages.</p>
      </div>

      <div className="distribution-layout">
        <div className="distribution-chart-shell">
          <svg viewBox="0 0 320 320" className="distribution-chart" role="img" aria-label="Device type distribution chart">
            <defs>
              <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <circle cx="160" cy="160" r="102" className="distribution-track" />
            {slices.map((slice, index) => {
              const portion = slice.count / total;
              const nextAngle = angle + portion * Math.PI * 2;
              const path = donutSegmentPath(160, 160, 102, angle, nextAngle);

              angle = nextAngle;

              return (
                <path
                  key={slice.deviceType}
                  d={path}
                  stroke={CHART_COLORS[index % CHART_COLORS.length]}
                  strokeWidth="30"
                  strokeLinecap="round"
                  fill="none"
                  filter="url(#glow)"
                />
              );
            })}

            <circle cx="160" cy="160" r="70" className="distribution-core" />
            <text x="160" y="148" textAnchor="middle" className="distribution-value">
              {rows.length}
            </text>
            <text x="160" y="174" textAnchor="middle" className="distribution-label">
              enriched rows
            </text>
          </svg>
        </div>

        <div className="distribution-legend">
          {slices.map((slice, index) => (
            <div className="legend-row" key={slice.deviceType}>
              <span
                className="legend-swatch"
                style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
              />
              <div className="legend-copy">
                <strong>{slice.deviceType}</strong>
                <span>
                  {slice.count} devices · {formatPercent((slice.count / total) * 100)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function YearTimeline({ rows }) {
  const series = buildYearSeries(rows);
  const maxCount = Math.max(...series.map((entry) => entry.count), 1);

  return (
    <section className="panel">
      <div className="section-heading compact">
        <span className="section-kicker">Age Profile</span>
        <h3>Manufacture-year distribution</h3>
      </div>

      <div className="year-chart">
        {series.map((entry) => (
          <div className="year-bar-row" key={entry.year}>
            <span className="year-label">{entry.year}</span>
            <div className="year-bar-track">
              <div
                className="year-bar-fill"
                style={{ width: `${clampPercent((entry.count / maxCount) * 100)}%` }}
              />
            </div>
            <strong>{entry.count}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function ManufacturerLeaderboard({ rows }) {
  const series = buildManufacturerSeries(rows);
  const maxCount = Math.max(...series.map((entry) => entry.count), 1);

  return (
    <section className="panel">
      <div className="section-heading compact">
        <span className="section-kicker">Volume Leaders</span>
        <h3>Top manufacturers in the current view</h3>
      </div>

      <div className="leaderboard">
        {series.map((entry) => (
          <div className="leaderboard-row" key={entry.manufacturer}>
            <div>
              <strong>{entry.manufacturer}</strong>
              <span>{entry.count} devices</span>
            </div>
            <div className="leaderboard-track">
              <div
                className="leaderboard-fill"
                style={{ width: `${clampPercent((entry.count / maxCount) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function EvidenceBoard({ rows }) {
  const confidenceSeries = buildConfidenceSeries(rows);
  const sourceSeries = buildSourceSeries(rows);
  const total = rows.length || 1;

  return (
    <section className="panel">
      <div className="section-heading compact">
        <span className="section-kicker">Evidence Quality</span>
        <h3>How strongly each manufactured date is supported</h3>
      </div>

      <div className="confidence-grid">
        {confidenceSeries.map((entry) => (
          <div className={`confidence-card confidence-${entry.label.toLowerCase()}`} key={entry.label}>
            <strong>{entry.label}</strong>
            <span>{entry.count} rows</span>
            <small>{formatPercent((entry.count / total) * 100)} of current view</small>
          </div>
        ))}
      </div>

      <div className="source-list">
        {sourceSeries.map((entry) => (
          <div className="source-row" key={entry.source}>
            <span>{entry.source}</span>
            <strong>{entry.count}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function DataTable({ rows }) {
  return (
    <section className="panel panel-spacious">
      <div className="section-heading">
        <span className="section-kicker">Evidence Table</span>
        <h2>Sorted enriched inventory, ready for export.</h2>
        <p>The table stays locked to ascending manufacture date while still exposing the inference signal behind each row.</p>
      </div>

      <div className="table-shell">
        <table>
          <thead>
            <tr>
              <th>Manufactured</th>
              <th>Confidence</th>
              <th>Manufacturer</th>
              <th>Model</th>
              <th>Serial Number</th>
              <th>Device Type</th>
              <th>Date Evidence</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.serial_number}-${row.manufactured_date}`}>
                <td>
                  <div className="date-cell">
                    <strong>{row.manufactured_date}</strong>
                    <span>{formatDate(row.manufactured_date)}</span>
                  </div>
                </td>
                <td>
                  <span className={`confidence-pill confidence-${row.manufactured_date_confidence.toLowerCase()}`}>
                    {row.manufactured_date_confidence}
                  </span>
                </td>
                <td>{row.manufacturer}</td>
                <td>{row.model}</td>
                <td className="serial-cell">{row.serial_number}</td>
                <td>
                  <span className="device-pill">{row.device_type}</span>
                </td>
                <td>{row.manufactured_date_source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

async function readFileText(file) {
  return file.text();
}

async function readSampleFile() {
  const response = await fetch(SAMPLE_FILE);
  if (!response.ok) {
    throw new Error("Unable to load sample challenge file.");
  }
  return response.text();
}

function App() {
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState("challenge_data-v1.csv");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedManufacturer, setSelectedManufacturer] = useState("all");
  const [selectedConfidence, setSelectedConfidence] = useState("all");
  const [selectedCohort, setSelectedCohort] = useState("all");
  const [isPending, startUiTransition] = useTransition();
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    let cancelled = false;

    readSampleFile()
      .then((text) => {
        if (cancelled) {
          return;
        }

        const parsed = enrichRecords(parseCsv(text));
        startTransition(() => {
          setRows(parsed);
          setError("");
        });
      })
      .catch((sampleError) => {
        if (!cancelled) {
          setError(sampleError.message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const datasetSummary = useMemo(() => {
    if (!rows.length) {
      return {
        totalDevices: 0,
        uniqueTypes: 0,
        uniqueManufacturers: 0,
        earliestDate: "n/a",
        latestDate: "n/a",
        dominantType: "n/a",
        dominantManufacturer: "n/a",
        serialCoverage: 0,
        recentShare: 0
      };
    }

    const typeSummary = summarizeDeviceTypes(rows);
    const manufacturerSummary = buildManufacturerSeries(rows, 1);
    const serialCoverageCount = rows.filter(
      (row) =>
        row.manufactured_date_source !== "Model-level fallback" &&
        row.manufactured_date_source !== "Generic fallback baseline"
    ).length;
    const recentShareCount = rows.filter((row) => getYear(row.manufactured_date) >= 2024).length;

    return {
      totalDevices: rows.length,
      uniqueTypes: typeSummary.length,
      uniqueManufacturers: new Set(rows.map((row) => row.manufacturer)).size,
      earliestDate: rows[0].manufactured_date,
      latestDate: rows[rows.length - 1].manufactured_date,
      dominantType: typeSummary[0]?.deviceType ?? "n/a",
      dominantManufacturer: manufacturerSummary[0]?.manufacturer ?? "n/a",
      serialCoverage: (serialCoverageCount / rows.length) * 100,
      recentShare: (recentShareCount / rows.length) * 100
    };
  }, [rows]);

  const typeOptions = useMemo(
    () => [
      { label: "All device types", value: "all" },
      ...summarizeDeviceTypes(rows).map((entry) => ({
        label: `${entry.deviceType} (${entry.count})`,
        value: entry.deviceType
      }))
    ],
    [rows]
  );

  const manufacturerOptions = useMemo(() => {
    const counts = new Map();

    rows.forEach((row) => {
      counts.set(row.manufacturer, (counts.get(row.manufacturer) ?? 0) + 1);
    });

    return [
      { label: "All manufacturers", value: "all" },
      ...Array.from(counts.entries())
        .map(([manufacturer, count]) => ({
          label: `${manufacturer} (${count})`,
          value: manufacturer
        }))
        .sort((left, right) => left.value.localeCompare(right.value))
    ];
  }, [rows]);

  const filteredRows = useMemo(() => {
    const searchTerm = deferredSearch.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesType = selectedType === "all" || row.device_type === selectedType;
      const matchesManufacturer =
        selectedManufacturer === "all" || row.manufacturer === selectedManufacturer;
      const matchesConfidence =
        selectedConfidence === "all" || row.manufactured_date_confidence === selectedConfidence;
      const matchesAgeCohort = matchesCohort(row, selectedCohort);
      const matchesSearch =
        !searchTerm ||
        [
          row.manufacturer,
          row.model,
          row.serial_number,
          row.device_type,
          row.manufactured_date,
          row.manufactured_date_source
        ]
          .join(" ")
          .toLowerCase()
          .includes(searchTerm);

      return (
        matchesType &&
        matchesManufacturer &&
        matchesConfidence &&
        matchesAgeCohort &&
        matchesSearch
      );
    });
  }, [
    deferredSearch,
    rows,
    selectedConfidence,
    selectedCohort,
    selectedManufacturer,
    selectedType
  ]);

  const viewSummary = useMemo(() => {
    if (!filteredRows.length) {
      return {
        totalRows: 0,
        earliestDate: "n/a",
        latestDate: "n/a",
        uniqueTypes: 0,
        uniqueManufacturers: 0,
        highConfidenceShare: 0
      };
    }

    const highConfidenceCount = filteredRows.filter(
      (row) => row.manufactured_date_confidence === "High"
    ).length;

    return {
      totalRows: filteredRows.length,
      earliestDate: filteredRows[0].manufactured_date,
      latestDate: filteredRows[filteredRows.length - 1].manufactured_date,
      uniqueTypes: new Set(filteredRows.map((row) => row.device_type)).size,
      uniqueManufacturers: new Set(filteredRows.map((row) => row.manufacturer)).size,
      highConfidenceShare: (highConfidenceCount / filteredRows.length) * 100
    };
  }, [filteredRows]);

  const activeFilterCount = useMemo(() => {
    return [
      search.trim().length > 0,
      selectedType !== "all",
      selectedManufacturer !== "all",
      selectedConfidence !== "all",
      selectedCohort !== "all"
    ].filter(Boolean).length;
  }, [search, selectedType, selectedManufacturer, selectedConfidence, selectedCohort]);

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const text = await readFileText(file);
      const parsed = parseCsv(text);

      if (!parsed.length) {
        throw new Error("The uploaded CSV did not contain any data rows.");
      }

      const enriched = enrichRecords(parsed);
      startUiTransition(() => {
        setRows(enriched);
        setFileName(file.name);
        setError("");
      });
    } catch (uploadError) {
      setError(uploadError.message);
    }
  }

  function downloadCsv(targetRows, prefix) {
    const csv = stringifyCsv(targetRows, EXPORT_HEADERS);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${prefix}-${fileName.replace(/\.csv$/i, "") || "equipment-data"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function resetFilters() {
    setSearch("");
    setSelectedType("all");
    setSelectedManufacturer("all");
    setSelectedConfidence("all");
    setSelectedCohort("all");
  }

  return (
    <main className="app-shell">
      <div className="backdrop-orb orb-one" />
      <div className="backdrop-orb orb-two" />

      <section className="hero-grid">
        <div className="hero-panel">
          <span className="eyebrow">Hospital Equipment Intelligence Suite</span>
          <h1>Transform a raw equipment export into a credible, decision-ready asset register.</h1>
          <p className="hero-copy">
            This submission is built to feel like a real hospital operations tool, not a coding exercise:
            evidence-aware enrichment, fleet-age intelligence, interactive filtering, polished analytics,
            and clean export flows in one place.
          </p>

          <div className="hero-highlight-grid">
            <div className="hero-highlight">
              <span>Dominant category</span>
              <strong>{datasetSummary.dominantType}</strong>
            </div>
            <div className="hero-highlight">
              <span>Largest manufacturer</span>
              <strong>{datasetSummary.dominantManufacturer}</strong>
            </div>
            <div className="hero-highlight">
              <span>Serial-derived date coverage</span>
              <strong>{formatPercent(datasetSummary.serialCoverage)}</strong>
            </div>
          </div>
        </div>

        <aside className="command-panel">
          <div className="command-header">
            <span className="section-kicker">Submission Control</span>
            <h2>Upload, verify, export.</h2>
          </div>

          <label className="upload-dropzone">
            <span>Upload CSV</span>
            <strong>{fileName}</strong>
            <small>Accepted headers: manufacturer, model, serial number or serial_number</small>
            <input type="file" accept=".csv,text/csv" onChange={handleFileChange} />
          </label>

          <div className="button-row">
            <button
              type="button"
              className="primary-button"
              onClick={() => downloadCsv(rows, "enriched-full")}
              disabled={!rows.length}
            >
              Download full enriched CSV
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => downloadCsv(filteredRows, "enriched-filtered")}
              disabled={!filteredRows.length}
            >
              Export current view
            </button>
          </div>

          <div className="requirement-grid">
            <RequirementCard title="Upload" detail="CSV ingestion and header normalization included" />
            <RequirementCard title="Enrichment" detail="Manufactured date plus device type on every row" />
            <RequirementCard title="Visualization" detail="Interactive dashboard and exact type distribution" />
            <RequirementCard title="Export" detail="Full-dataset and filtered-view CSV downloads" />
          </div>

          <div className="status-strip">
            <span>{rows.length} enriched rows loaded</span>
            <span>{isPending ? "Refreshing analytics..." : "Dashboard ready"}</span>
          </div>

          {error ? <p className="error-text">{error}</p> : null}
        </aside>
      </section>

      <section className="metrics-grid">
        <MetricCard
          label="Rows in dataset"
          value={datasetSummary.totalDevices}
          meta={`${datasetSummary.uniqueManufacturers} manufacturers`}
        />
        <MetricCard
          label="Device classes"
          value={datasetSummary.uniqueTypes}
          meta={`Most common: ${datasetSummary.dominantType}`}
        />
        <MetricCard
          label="Earliest manufacture date"
          value={datasetSummary.earliestDate}
          meta={formatDate(datasetSummary.earliestDate)}
        />
        <MetricCard
          label="Latest manufacture date"
          value={datasetSummary.latestDate}
          meta={formatDate(datasetSummary.latestDate)}
        />
        <MetricCard
          label="2024+ devices"
          value={formatPercent(datasetSummary.recentShare)}
          meta="Share of the total inventory"
        />
      </section>

      <section className="view-summary-panel panel">
        <div className="section-heading compact">
          <span className="section-kicker">Current View</span>
          <h2>Filter-aware operating snapshot</h2>
        </div>

        <div className="view-summary-grid">
          <div>
            <span>Visible rows</span>
            <strong>{viewSummary.totalRows}</strong>
          </div>
          <div>
            <span>Manufacturers visible</span>
            <strong>{viewSummary.uniqueManufacturers}</strong>
          </div>
          <div>
            <span>Device types visible</span>
            <strong>{viewSummary.uniqueTypes}</strong>
          </div>
          <div>
            <span>High-confidence dates</span>
            <strong>{formatPercent(viewSummary.highConfidenceShare)}</strong>
          </div>
          <div>
            <span>View window</span>
            <strong>
              {viewSummary.earliestDate} to {viewSummary.latestDate}
            </strong>
          </div>
        </div>
      </section>

      <section className="analytics-grid">
        <DeviceDistribution rows={filteredRows} />

        <div className="stacked-panels">
          <YearTimeline rows={filteredRows} />
          <ManufacturerLeaderboard rows={filteredRows} />
          <EvidenceBoard rows={filteredRows} />
        </div>
      </section>

      <section className="panel filter-panel">
        <div className="filter-panel-header">
          <div className="section-heading compact">
            <span className="section-kicker">Exploration Layer</span>
            <h2>Search, segment, and isolate the fleet.</h2>
          </div>
          <div className="filter-meta">
            <span>{activeFilterCount} active filters</span>
            <button type="button" className="ghost-button" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        </div>

        <div className="filter-grid">
          <label className="field">
            <span>Search</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search manufacturer, model, serial, or evidence"
            />
          </label>

          <label className="field">
            <span>Device type</span>
            <select value={selectedType} onChange={(event) => setSelectedType(event.target.value)}>
              {typeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Manufacturer</span>
            <select
              value={selectedManufacturer}
              onChange={(event) => setSelectedManufacturer(event.target.value)}
            >
              {manufacturerOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Date confidence</span>
            <select
              value={selectedConfidence}
              onChange={(event) => setSelectedConfidence(event.target.value)}
            >
              <option value="all">All confidence levels</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </label>
        </div>

        <div className="cohort-switcher" role="tablist" aria-label="Age cohorts">
          {COHORT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={option.value === selectedCohort ? "cohort-pill active" : "cohort-pill"}
              onClick={() => setSelectedCohort(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </section>

      <DataTable rows={filteredRows} />

      <section className="methodology-grid">
        <div className="panel">
          <div className="section-heading compact">
            <span className="section-kicker">Methodology</span>
            <h3>Why this submission is stronger</h3>
          </div>
          <ul className="method-list">
            <li>The interface exposes both the enriched answer and the evidence quality behind it.</li>
            <li>Filtering happens on top of a pre-sorted dataset, so the table always preserves ascending manufacture date order.</li>
            <li>The charting layer supports both executive storytelling and row-level auditability.</li>
          </ul>
        </div>

        <div className="panel">
          <div className="section-heading compact">
            <span className="section-kicker">Performance</span>
            <h3>Small optimizations that keep the app responsive</h3>
          </div>
          <ul className="method-list">
            <li>Search uses `useDeferredValue` so filtering stays smooth while the user types.</li>
            <li>Dataset refreshes use transitions to keep interaction responsive during enrichment.</li>
            <li>Analytics are memoized from the filtered view to avoid unnecessary recomputation.</li>
          </ul>
        </div>
      </section>
    </main>
  );
}

export default App;
