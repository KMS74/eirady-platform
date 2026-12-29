import type { SupportedLocale } from '@eirady/shared';
import ExcelJS from 'exceljs';

export interface ExportColumnDef<TRow> {
  key: string;
  headerEn: string;
  headerAr: string;
  width?: number;
  isCurrency?: boolean;
  isPercent?: boolean;
  value: (row: TRow) => string | number | null | undefined;
}

const FORMULA_TRIGGER_REGEX = /^[=+\-@\t\r]/;

function sanitizeCsvString(raw: string): string {
  // Neutralize spreadsheet formula injection on string values (not pure numbers)
  const isPureNumber = /^-?\d+(\.\d+)?$/.test(raw.trim());
  const safe =
    !isPureNumber && FORMULA_TRIGGER_REGEX.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Generates an RFC 4180 UTF-8 CSV with BOM (\uFEFF) so Arabic headers and names
 * render properly in Microsoft Excel on Windows & macOS.
 */
export function generateUtf8BomCsv<TRow>(
  columns: readonly ExportColumnDef<TRow>[],
  rows: readonly TRow[],
  locale: SupportedLocale,
): Buffer {
  const headerLine = columns
    .map((col) =>
      sanitizeCsvString(locale === 'ar' ? col.headerAr : col.headerEn),
    )
    .join(',');

  const dataLines = rows.map((row) =>
    columns
      .map((col) => {
        const val = col.value(row);
        if (val === null || val === undefined) {
          return '';
        }
        return sanitizeCsvString(String(val));
      })
      .join(','),
  );

  const csvContent = `\uFEFF${[headerLine, ...dataLines].join('\r\n')}\r\n`;
  return Buffer.from(csvContent, 'utf8');
}

/**
 * Generates a styled Excel (.xlsx) workbook buffer with RTL sheet support when locale === 'ar'.
 */
export async function generateStyledXlsxBuffer<TRow>(input: {
  sheetName: string;
  columns: readonly ExportColumnDef<TRow>[];
  rows: readonly TRow[];
  locale: SupportedLocale;
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Eirady Property Management';
  workbook.created = new Date();

  const safeSheetName = input.sheetName
    .replace(/[\\/*?:[\]]/g, ' ')
    .trim()
    .slice(0, 31) || 'Report';

  const sheet = workbook.addWorksheet(safeSheetName, {
    views: [
      {
        state: 'frozen',
        ySplit: 1,
        rightToLeft: input.locale === 'ar',
      },
    ],
  });

  sheet.columns = input.columns.map((col) => ({
    header: input.locale === 'ar' ? col.headerAr : col.headerEn,
    key: col.key,
    width: col.width ?? 18,
  }));

  // Style header row in Nile Spruce (#102D28) with crisp white bold text
  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF102D28' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: input.locale === 'ar' ? 'right' : 'left',
    };
  });

  for (const row of input.rows) {
    const rowValues: Record<string, string | number> = {};
    for (const col of input.columns) {
      const raw = col.value(row);
      if (raw === null || raw === undefined || raw === '') {
        rowValues[col.key] = '';
      } else if (col.isCurrency || col.isPercent) {
        const numeric = Number(raw);
        rowValues[col.key] = Number.isFinite(numeric)
          ? col.isPercent
            ? numeric / 100
            : numeric
          : String(raw);
      } else {
        const str = String(raw);
        rowValues[col.key] =
          !/^-?\d+(\.\d+)?$/.test(str.trim()) && FORMULA_TRIGGER_REGEX.test(str)
            ? `'${str}`
            : str;
      }
    }

    const added = sheet.addRow(rowValues);
    input.columns.forEach((col, index) => {
      const cell = added.getCell(index + 1);
      if (col.isCurrency) {
        cell.numFmt = '#,##0.00';
      } else if (col.isPercent) {
        cell.numFmt = '0.0%';
      }
    });
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
