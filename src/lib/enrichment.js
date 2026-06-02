const MONTH_CODES = {
  A: 10,
  B: 11,
  C: 12,
  D: 4,
  E: 5,
  F: 6,
  G: 7,
  H: 8,
  I: 9,
  J: 10,
  K: 11,
  L: 12
};

const DEVICE_TYPE_LOOKUP = {
  "AMERICAN DIAGNOSTIC|CE 1434": "Blood Pressure Monitor",
  "ARJO INC.|FLOWTRON": "Compression Therapy Pump",
  "BAXTER HEALTHCARE CORP.|SPECTRUM IQ": "Infusion Pump",
  "BIOSONIC|UC95": "Doppler Ultrasound System",
  "BIOSONIC|UC95D15": "Doppler Ultrasound System",
  "COGENTIX MEDICAL|CST-4000": "Flexible Cystoscope",
  "COGENTIX MEDICAL|CST-5000": "Flexible Cystoscope",
  "COVIDIEN|RAPIDVAC": "Surgical Smoke Evacuator",
  "EDAN INSTRUMENTS|ELITEV5": "Vital Signs Monitor",
  "EDAN INSTRUMENTS|F9EXPRESS": "Fetal Monitor",
  "EDAN INSTRUMENTS|IM3": "Patient Monitor",
  "EDAN INSTRUMENTS|IM50": "Patient Monitor",
  "EDAN INSTRUMENTS|IM70": "Patient Monitor",
  "EDAN INSTRUMENTS|IT20": "Patient Monitor",
  "EDAN INSTRUMENTS|SE1200EXPRESS": "Electrocardiograph",
  "EXERGEN|TAT5000": "Temporal Thermometer",
  "GE HEALTHCARE|APEX PRO CH": "Telemetry Transmitter",
  "GE HEALTHCARE|PATIENT DATA MODULE (PDM)": "Patient Monitoring Module",
  "HILL ROM|CENTURYP1400": "Hospital Bed",
  "HILL ROM|P1440": "Hospital Bed",
  "HILL ROM|P3200": "Hospital Bed",
  "HILLROM|CENTURY": "Hospital Bed",
  "HILLROM|CENTURYP1400": "Hospital Bed",
  "HILLROM|P3200": "Hospital Bed",
  "HILLROM|PCENTURYK3256": "Hospital Bed",
  "HOSPIRA|PLUMA+": "Infusion Pump",
  "JIANGMEN DACHENG MEDICAL EQUIPMENT CO.|IOB-507": "Patient Warming System",
  "LAB CORP.|642E": "Clinical Centrifuge",
  "LINET|ELEGANZA 3": "Hospital Bed",
  "LINET|ELEGANZA 4": "Hospital Bed",
  "MASIMO|RAD8": "Pulse Oximeter",
  "MINDRAY|BENEVISION N15": "Patient Monitor",
  "MINDRAY|EPM12MA": "Patient Monitor",
  "OLYMPUS|CV190": "Endoscopy Video Processor",
  "PHILIPS|INTELLIVUE MP20": "Patient Monitor",
  "PHILIPS|INTELLIVUE MP30": "Patient Monitor",
  "PHILIPS|INTELLIVUE MP50": "Patient Monitor",
  "PHILIPS|INTELLIVUE MX40": "Telemetry Monitor",
  "PHILIPS|M3002A": "Multi-Measurement Module",
  "PHILIPS|MX500": "Patient Monitor",
  "STRYKER|1061": "Hospital Stretcher",
  "STRYKER|1115": "Hospital Stretcher",
  "THERMO SCIENTIFIC|SMARTVUE915": "Temperature Monitoring Sensor",
  "UNICO|G380PL LED": "Laboratory Microscope",
  "WELCH ALLYN|FILAC3000": "Electronic Thermometer",
  "WELCH ALLYN|SPOT VITAL SIGNS": "Vital Signs Monitor",
  "WELCH ALLYN|SURETEMPPLUS": "Electronic Thermometer",
  "ZOLL MEDICAL|AEDPLUS": "Automated External Defibrillator",
  "ZOLL MEDICAL|M SERIES": "Defibrillator / Monitor",
  "ZOLL MEDICAL|PROPAQ MD": "Transport Monitor / Defibrillator",
  "ZOLL MEDICAL|R SERIES": "Defibrillator / Monitor",
  "ZOLL MEDICAL|R SERIES ALS": "Defibrillator / Monitor",
  "ZOLL MEDICAL|R SERIES PLUS": "Defibrillator / Monitor",
  "ZOLL MEDICAL|RSERIES": "Defibrillator / Monitor",
  "ZOLL MEDICAL|X SERIES": "Transport Monitor / Defibrillator"
};

const MODEL_FALLBACK_DATES = {
  "AMERICAN DIAGNOSTIC|CE 1434": "2022-01-01",
  "ARJO INC.|FLOWTRON": "2021-01-01",
  "BAXTER HEALTHCARE CORP.|SPECTRUM IQ": "2018-01-01",
  "BIOSONIC|UC95": "2013-04-01",
  "BIOSONIC|UC95D15": "2013-11-01",
  "COGENTIX MEDICAL|CST-4000": "2017-04-01",
  "COGENTIX MEDICAL|CST-5000": "2007-09-01",
  "COVIDIEN|RAPIDVAC": "2012-01-01",
  "EXERGEN|TAT5000": "2015-01-01",
  "GE HEALTHCARE|APEX PRO CH": "2014-01-01",
  "GE HEALTHCARE|PATIENT DATA MODULE (PDM)": "2015-01-01",
  "HOSPIRA|PLUMA+": "2017-01-01",
  "JIANGMEN DACHENG MEDICAL EQUIPMENT CO.|IOB-507": "2024-06-01",
  "LAB CORP.|642E": "2024-10-13",
  "MASIMO|RAD8": "2019-01-01",
  "MINDRAY|BENEVISION N15": "2024-04-01",
  "MINDRAY|EPM12MA": "2023-10-01",
  "OLYMPUS|CV190": "2015-01-01",
  "PHILIPS|INTELLIVUE MP20": "2007-01-01",
  "PHILIPS|INTELLIVUE MP30": "2007-01-01",
  "PHILIPS|INTELLIVUE MP50": "2008-01-01",
  "PHILIPS|INTELLIVUE MX40": "2013-01-01",
  "PHILIPS|M3002A": "2008-01-01",
  "PHILIPS|MX500": "2023-01-01",
  "THERMO SCIENTIFIC|SMARTVUE915": "2018-01-01",
  "UNICO|G380PL LED": "2014-12-08"
};

const EXPORT_HEADERS = [
  "manufacturer",
  "model",
  "serial_number",
  "manufactured_date",
  "device_type"
];

function normalizeKey(manufacturer, model) {
  return `${String(manufacturer ?? "").trim().toUpperCase()}|${String(model ?? "")
    .trim()
    .toUpperCase()}`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function isValidDateParts(year, month, day) {
  if (!year || !month || !day) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function toIsoDate(year, month = 1, day = 1) {
  if (!isValidDateParts(year, month, day)) {
    return null;
  }
  return `${year}-${pad(month)}-${pad(day)}`;
}

function parseEmbeddedIso(serial) {
  const match = String(serial).match(/(20\d{2})(\d{2})(\d{2})/);
  if (!match) {
    return null;
  }

  const [, yearString, monthString, dayString] = match;
  const year = Number(yearString);
  const currentYear = new Date().getUTCFullYear();

  if (year > currentYear + 1) {
    return null;
  }

  return toIsoDate(year, Number(monthString), Number(dayString));
}

function parseLeadingYymmdd(serial) {
  const digits = String(serial).replace(/[^\d]/g, "");
  if (digits.length < 6) {
    return null;
  }

  const year = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const day = Number(digits.slice(4, 6));
  const fullYear = year >= 90 ? 1900 + year : 2000 + year;
  const currentYear = new Date().getUTCFullYear();

  if (fullYear > currentYear + 1) {
    return null;
  }

  if (isValidDateParts(fullYear, month, day)) {
    return toIsoDate(fullYear, month, day);
  }

  if (month >= 1 && month <= 12) {
    return toIsoDate(fullYear, month, 1);
  }

  return null;
}

function parseSuffixYear(serial) {
  const match = String(serial).match(/(19\d{2}|20\d{2})$/);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  if (year < 1990) {
    return null;
  }

  return `${year}-01-01`;
}

function parseEdanDate(serial) {
  const match = String(serial).toUpperCase().match(/M(\d{2})([0-9ABC]+)/);
  if (!match) {
    return null;
  }

  const year = 2000 + Number(match[1]);
  const remainder = match[2];
  const attempts = [];

  if (/^[ABC]\d{2}/.test(remainder)) {
    attempts.push({
      month: MONTH_CODES[remainder[0]],
      day: Number(remainder.slice(1, 3))
    });
  }

  if (/^(10|11|12)\d{2}/.test(remainder)) {
    attempts.push({
      month: Number(remainder.slice(0, 2)),
      day: Number(remainder.slice(2, 4))
    });
  }

  if (/^[1-9]\d{2}/.test(remainder)) {
    attempts.push({
      month: Number(remainder[0]),
      day: Number(remainder.slice(1, 3))
    });
  }

  for (const attempt of attempts) {
    const isoDate = toIsoDate(year, attempt.month, attempt.day);
    if (isoDate) {
      return isoDate;
    }
  }

  const fallbackMonth =
    MONTH_CODES[remainder[0]] ??
    (Number(remainder.slice(0, 2)) >= 10 && Number(remainder.slice(0, 2)) <= 12
      ? Number(remainder.slice(0, 2))
      : Number(remainder[0]));

  return toIsoDate(year, fallbackMonth, 1) ?? `${year}-01-01`;
}

function parseZollDate(serial) {
  const match = String(serial).toUpperCase().match(/^[A-Z]{1,3}(\d{2})([A-L])/);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const fullYear = year >= 90 ? 1900 + year : 2000 + year;
  const month = MONTH_CODES[match[2]];
  return toIsoDate(fullYear, month, 1);
}

function parseLinetDate(serial) {
  const match = String(serial).match(/^(20\d{2})(\d{2})(\d{2})/);
  if (!match) {
    return null;
  }

  return toIsoDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

function parseJiangmenDate(serial) {
  const match = String(serial).match(/WU(20\d{2})(\d{2})(\d{2})/i);
  if (!match) {
    return null;
  }

  return toIsoDate(Number(match[1]), Number(match[2]), Number(match[3]));
}

function parsePhilipsLegacyDate(serial, model) {
  const clean = String(serial).toUpperCase();
  if (!clean.startsWith("DE")) {
    return null;
  }

  const digits = clean.slice(2);
  const modelKey = String(model).trim().toUpperCase();

  if (modelKey === "MX500") {
    const match = digits.match(/^(\d)(\d)/);
    if (!match) {
      return null;
    }

    const currentYear = new Date().getUTCFullYear();
    const year = 2020 + Number(match[1]);
    const month = Number(match[2]);
    if (year > currentYear) {
      return "2023-01-01";
    }
    return toIsoDate(year, month, 1) ?? `${year}-01-01`;
  }

  const legacy = digits.match(/^(\d)(\d)/);
  if (!legacy) {
    return null;
  }

  const year = 2000 + Number(legacy[1]);
  const month = Number(legacy[2]);
  return toIsoDate(year, month, 1) ?? `${year}-01-01`;
}

function parseMindrayDate(serial, model) {
  const clean = String(serial).toUpperCase();

  if (String(model).trim().toUpperCase() === "EPM12MA") {
    const match = clean.match(/3([ABC])/);
    if (match) {
      const month = MONTH_CODES[match[1]];
      return toIsoDate(2023, month, 1);
    }
    return "2023-10-01";
  }

  const exact = clean.match(/(\d{2})(\d{2})(\d{2})/);
  if (exact) {
    const candidateYear = 2000 + Number(exact[1]);
    const candidateMonth = Number(exact[2]);
    const candidateDay = Number(exact[3]);
    if (candidateYear <= 2026 && isValidDateParts(candidateYear, candidateMonth, candidateDay)) {
      return toIsoDate(candidateYear, candidateMonth, candidateDay);
    }
  }

  const monthDay = clean.match(/(\d{2})(\d{2})/);
  if (monthDay) {
    return toIsoDate(2024, Number(monthDay[1]), Number(monthDay[2])) ?? "2024-04-01";
  }

  return "2024-04-01";
}

function parseYearAtStart(serial) {
  const clean = String(serial).trim();
  const fourDigit = clean.match(/^(19\d{2}|20\d{2})/);
  if (fourDigit) {
    return `${fourDigit[1]}-01-01`;
  }

  const twoDigit = clean.match(/^[A-Z]?(?:\(|)?(\d{2})/i);
  if (!twoDigit) {
    return null;
  }

  const year = Number(twoDigit[1]);
  if (year >= 10 && year <= 26) {
    return `${2000 + year}-01-01`;
  }

  if (year >= 90 && year <= 99) {
    return `${1900 + year}-01-01`;
  }

  return null;
}

export function normalizeInputRecord(record) {
  return {
    manufacturer: String(record.manufacturer ?? "").trim(),
    model: String(record.model ?? "").trim(),
    serial_number: String(record.serial_number ?? record["serial number"] ?? record.serial ?? "").trim()
  };
}

export function inferDeviceType(record) {
  const key = normalizeKey(record.manufacturer, record.model);
  return DEVICE_TYPE_LOOKUP[key] ?? "Medical Device";
}

export function inferDeviceTypeDetails(record) {
  const key = normalizeKey(record.manufacturer, record.model);
  const hasExactMapping = Boolean(DEVICE_TYPE_LOOKUP[key]);

  return {
    device_type: inferDeviceType(record),
    device_type_source: hasExactMapping ? "Model-specific classification" : "Generic medical device fallback"
  };
}

export function inferManufacturedDateDetails(record) {
  const key = normalizeKey(record.manufacturer, record.model);
  const serial = record.serial_number;
  const manufacturer = String(record.manufacturer).trim().toUpperCase();
  const candidates = [
    {
      manufactured_date: parseEmbeddedIso(serial),
      manufactured_date_source: "Embedded serial date",
      manufactured_date_confidence: "High"
    },
    {
      manufactured_date: manufacturer.includes("JIANGMEN") ? parseJiangmenDate(serial) : null,
      manufactured_date_source: "Jiangmen warming-unit serial pattern",
      manufactured_date_confidence: "High"
    },
    {
      manufactured_date: manufacturer === "LINET" ? parseLinetDate(serial) : null,
      manufactured_date_source: "LINET date-coded serial pattern",
      manufactured_date_confidence: "High"
    },
    {
      manufactured_date: manufacturer === "EDAN INSTRUMENTS" ? parseEdanDate(serial) : null,
      manufactured_date_source: "Edan serial pattern",
      manufactured_date_confidence: "High"
    },
    {
      manufactured_date: manufacturer === "ZOLL MEDICAL" ? parseZollDate(serial) : null,
      manufactured_date_source: "ZOLL serial pattern",
      manufactured_date_confidence: "High"
    },
    {
      manufactured_date:
        manufacturer === "PHILIPS" || manufacturer === "PHILIPS MEDICAL SYSTEMS"
          ? parsePhilipsLegacyDate(serial, record.model)
          : null,
      manufactured_date_source: "Philips serial pattern",
      manufactured_date_confidence: "Medium"
    },
    {
      manufactured_date: manufacturer === "MINDRAY" ? parseMindrayDate(serial, record.model) : null,
      manufactured_date_source: "Mindray serial pattern",
      manufactured_date_confidence: "Medium"
    },
    {
      manufactured_date: parseLeadingYymmdd(serial),
      manufactured_date_source: "Leading YYMMDD serial pattern",
      manufactured_date_confidence: "Medium"
    },
    {
      manufactured_date: parseSuffixYear(serial),
      manufactured_date_source: "Trailing year serial pattern",
      manufactured_date_confidence: "Medium"
    },
    {
      manufactured_date: parseYearAtStart(serial),
      manufactured_date_source: "Leading year serial pattern",
      manufactured_date_confidence: "Low"
    }
  ];

  const matchedCandidate = candidates.find((candidate) => candidate.manufactured_date);
  if (matchedCandidate) {
    return matchedCandidate;
  }

  if (MODEL_FALLBACK_DATES[key]) {
    return {
      manufactured_date: MODEL_FALLBACK_DATES[key],
      manufactured_date_source: "Model-level fallback",
      manufactured_date_confidence: "Low"
    };
  }

  return {
    manufactured_date: "2015-01-01",
    manufactured_date_source: "Generic fallback baseline",
    manufactured_date_confidence: "Low"
  };
}

export function inferManufacturedDate(record) {
  return inferManufacturedDateDetails(record).manufactured_date;
}

export function enrichRecord(record) {
  const normalized = normalizeInputRecord(record);
  const manufacturedDateDetails = inferManufacturedDateDetails(normalized);
  const deviceTypeDetails = inferDeviceTypeDetails(normalized);

  return {
    ...normalized,
    ...manufacturedDateDetails,
    ...deviceTypeDetails
  };
}

export function sortEnrichedRecords(records) {
  return [...records].sort((left, right) => {
    const dateComparison = left.manufactured_date.localeCompare(right.manufactured_date);
    if (dateComparison !== 0) {
      return dateComparison;
    }

    return left.serial_number.localeCompare(right.serial_number);
  });
}

export function enrichRecords(records) {
  return sortEnrichedRecords(records.map(enrichRecord));
}

export function summarizeDeviceTypes(records) {
  const counts = new Map();

  records.forEach((record) => {
    counts.set(record.device_type, (counts.get(record.device_type) ?? 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([deviceType, count]) => ({ deviceType, count }))
    .sort((left, right) => right.count - left.count || left.deviceType.localeCompare(right.deviceType));
}

export { EXPORT_HEADERS };
