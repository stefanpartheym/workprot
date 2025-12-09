import exceljs from "exceljs";
import type { Workprot } from "./workprot";
import type { Config } from "../config/config";

export async function serializeXlsxFile(
  config: Config,
  path: string,
  workprot: Workprot,
): Promise<void> {
  const wb = serializeXlsx(config, workprot);
  await wb.xlsx.writeFile(path);
}

export function serializeXlsx(
  config: Config,
  workprot: Workprot,
): exceljs.Workbook {
  const wb = new exceljs.Workbook();
  const sheet = wb.addWorksheet("wp");
  const columns = config.data.xlsx.columns;

  // Add header row.
  const headerRow = sheet.addRow(columns.headers);
  headerRow.font = { bold: true };

  // Set column widths and styles.
  columns.columns.forEach((col) => {
    const column = sheet.getColumn(col.index);
    column.width = col.width;
    column.alignment = { vertical: "top", horizontal: "left" };
  });

  // Add workprot entries as rows.
  workprot.entries.forEach((entry) => {
    const worklog = entry.logs.map((log) => `- ${log}`).join("\n");
    const rowData = [];
    rowData[columns.project.index] = workprot.project;
    rowData[columns.date.index] = entry.dateString;
    rowData[columns.author.index] = workprot.author;
    rowData[columns.duration.index] = entry.total;
    rowData[columns.worklog.index] = worklog;
    const row = sheet.addRow(rowData);
    const cell = row.getCell(columns.worklog.index);
    // Enable text wrap for worklog cells.
    cell.alignment = { wrapText: true };
  });

  return wb;
}
