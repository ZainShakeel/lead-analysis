import * as XLSX from "xlsx";
import path from "path";
import fs from "fs";

// Maps a Lead.vendorCategory tag (from HubSpot's "SDR Vendor Category"
// property, e.g. "HR", "Medical") to its sheet name in the committed
// vendor-checklist workbook. Sheet names carry inconsistent leading/
// trailing spaces in the source file — trimmed here once, at the source.
const SHEET_BY_CATEGORY: Record<string, string> = {};
let sheetNamesCache: string[] | null = null;

function loadWorkbook() {
  const filePath = path.join(process.cwd(), "data", "vendor-checklist.xlsx");
  const buffer = fs.readFileSync(filePath);
  return XLSX.read(buffer, { type: "buffer" });
}

function getSheetNames(): string[] {
  if (sheetNamesCache) return sheetNamesCache;
  const wb = loadWorkbook();
  sheetNamesCache = wb.SheetNames;
  return sheetNamesCache;
}

/**
 * Returns the vendor checklist sheet (as a compact CSV string, for feeding
 * into a Claude prompt) matching a lead's vendor category tag. Falls back
 * to a fuzzy/substring match since category tags don't always exactly
 * match sheet names (e.g. "Legal" vs " Legal Practice Management").
 * Returns null if no sheet matches any of the lead's category tags.
 */
export function getVendorChecklistCsv(vendorCategory: string | null | undefined): string | null {
  if (!vendorCategory) return null;

  const wb = loadWorkbook();
  const tags = vendorCategory.split(";").map((t) => t.trim().toLowerCase()).filter(Boolean);

  for (const tag of tags) {
    const sheetName = wb.SheetNames.find(
      (name) => name.trim().toLowerCase() === tag || name.trim().toLowerCase().includes(tag) || tag.includes(name.trim().toLowerCase())
    );
    if (sheetName) {
      const sheet = wb.Sheets[sheetName];
      return XLSX.utils.sheet_to_csv(sheet);
    }
  }
  return null;
}

/** All sheet/category names in the checklist, for cross-vendor-fit comparison. */
export function getAllVendorCategoryNames(): string[] {
  return getSheetNames().map((n) => n.trim());
}

export function getVendorChecklistCsvByCategoryName(categoryName: string): string | null {
  const wb = loadWorkbook();
  const sheetName = wb.SheetNames.find((name) => name.trim().toLowerCase() === categoryName.trim().toLowerCase());
  if (!sheetName) return null;
  return XLSX.utils.sheet_to_csv(wb.Sheets[sheetName]);
}
