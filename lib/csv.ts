/** CSV helpers: flat import parse + generic download for dues export. */

export type FlatImportRow = {
  block: string;
  number: string;
  floor: string;
};

export function parseFlatsCsv(text: string): { rows: FlatImportRow[]; parseErrors: string[] } {
  const parseErrors: string[] = [];
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (!lines.length) {
    return { rows: [], parseErrors: ["File is empty"] };
  }

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const numberIdx = header.findIndex((h) => h === "number" || h === "flat" || h === "flat_number");
  const blockIdx = header.findIndex((h) => h === "block" || h === "wing" || h === "tower");
  const floorIdx = header.findIndex((h) => h === "floor");

  if (numberIdx < 0) {
    return {
      rows: [],
      parseErrors: ["Header must include a number (or flat) column"],
    };
  }

  const rows: FlatImportRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const number = (cols[numberIdx] || "").trim();
    if (!number) {
      parseErrors.push(`Row ${i + 1}: missing flat number`);
      continue;
    }
    rows.push({
      block: blockIdx >= 0 ? (cols[blockIdx] || "").trim() : "",
      number,
      floor: floorIdx >= 0 ? (cols[floorIdx] || "").trim() : "",
    });
  }

  return { rows, parseErrors };
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}

/** Fallback sample only — full RV Uddiipta inventory is public/maa-flats-template.csv. */
export const FLATS_CSV_TEMPLATE =
  "block,number,floor\nA,A101,1\nA,A104,1\nA,A105,1\nB,B102,1\nB,B201,2\n";

export const FLATS_CSV_TEMPLATE_URL = "/maa-flats-template.csv";

export function csvEscape(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const lines = [
    headers.map(csvEscape).join(","),
    ...rows.map((row) => row.map(csvEscape).join(",")),
  ];
  return lines.join("\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
