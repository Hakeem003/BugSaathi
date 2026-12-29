// Minimal RFC-4180 compliant CSV parser (handles quoted fields, escaped quotes, CRLF/LF, UTF-8 BOM)
export function parseCsvText(csvText) {
  const input = String(csvText || "").replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => String(cell).trim().length > 0));
}

const EXPECTED_HEADERS = ["feedback", "date", "game", "platform", "build", "source"];

export function parseFeedbackCsv(csvText) {
  const rawRows = parseCsvText(csvText);
  if (rawRows.length === 0) {
    return { rows: [], warnings: ["CSV file is empty."], totalDataRows: 0, headerValid: false };
  }

  const headerRow = rawRows[0].map((h) => String(h || "").trim().toLowerCase());
  const feedbackIdx = headerRow.findIndex((h) =>
    ["feedback", "complaint", "message", "text", "description"].includes(h)
  );

  if (feedbackIdx === -1) {
    return {
      rows: [],
      warnings: [
        `Missing required "feedback" column. Expected header: ${EXPECTED_HEADERS.join(",")}`
      ],
      totalDataRows: 0,
      headerValid: false
    };
  }

  const colIndex = {
    feedback: feedbackIdx,
    date: headerRow.indexOf("date"),
    game: headerRow.findIndex((h) => ["game", "title", "gamename"].includes(h)),
    platform: headerRow.indexOf("platform"),
    build: headerRow.findIndex((h) => ["build", "version", "buildversion"].includes(h)),
    source: headerRow.findIndex((h) => ["source", "channel"].includes(h))
  };

  const rows = [];
  const warnings = [];
  const dataRows = rawRows.slice(1);

  dataRows.forEach((cells, idx) => {
    const lineNum = idx + 2;
    const read = (i) => (i >= 0 && i < cells.length ? String(cells[i] || "").trim() : "");
    const feedback = read(colIndex.feedback).slice(0, 4000);

    if (feedback.length < 3) {
      warnings.push(`Row ${lineNum}: skipped (feedback text missing or too short).`);
      return;
    }

    const rawDate = read(colIndex.date);
    if (rawDate) {
      const d = new Date(rawDate);
      if (Number.isNaN(d.getTime())) {
        warnings.push(`Row ${lineNum}: unrecognised date "${rawDate}" — left unset.`);
      }
    }

    rows.push({
      feedback,
      date: rawDate && !Number.isNaN(new Date(rawDate).getTime()) ? rawDate : "",
      game: read(colIndex.game).slice(0, 80),
      platform: read(colIndex.platform).slice(0, 60),
      build: read(colIndex.build).slice(0, 40),
      source: read(colIndex.source).slice(0, 60) || "CSV Import"
    });
  });

  return {
    rows,
    warnings,
    totalDataRows: dataRows.length,
    headerValid: true,
    detectedColumns: Object.entries(colIndex)
      .filter(([, idx]) => idx >= 0)
      .map(([name]) => name)
  };
}
