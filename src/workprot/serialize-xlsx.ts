import exceljs from "exceljs";
import type { Workprot } from "./workprot";

class ColumnDefinition {
  constructor(
    /**
     * Column name.
     */
    public name: string,

    /**
     * 1-based column index.
     */
    readonly index: number,

    /**
     * Column width in characters.
     */
    readonly width: number = 14,
  ) {}

  get zeroBasedIndex(): number {
    return this.index - 1;
  }
}

class ColumnDefinitions {
  project: ColumnDefinition = new ColumnDefinition("Project", 1);
  date: ColumnDefinition = new ColumnDefinition("Date", 2);
  author: ColumnDefinition = new ColumnDefinition("Author", 3, 20);
  duration: ColumnDefinition = new ColumnDefinition("Duration (h)", 4);
  worklog: ColumnDefinition = new ColumnDefinition("Description", 5, 100);

  setNames(names: string[]): void {
    if (names.length < this.length) {
      throw new Error("Missing column names");
    }
    this.project.name = names[this.project.zeroBasedIndex]!;
    this.date.name = names[this.date.zeroBasedIndex]!;
    this.author.name = names[this.author.zeroBasedIndex]!;
    this.duration.name = names[this.duration.zeroBasedIndex]!;
    this.worklog.name = names[this.worklog.zeroBasedIndex]!;
  }

  get columns(): ColumnDefinition[] {
    return [
      this.project,
      this.date,
      this.author,
      this.duration,
      this.worklog,
    ].sort((a, b) => a.index - b.index);
  }

  get headers(): string[] {
    return this.columns.map((col) => col.name);
  }

  get length(): number {
    return this.columns.length;
  }
}

export async function serializeXlsxFile(
  path: string,
  workprot: Workprot,
  headers?: string[],
): Promise<void> {
  const wb = serializeXlsx(workprot, headers);
  await wb.xlsx.writeFile(path);
}

export function serializeXlsx(
  workprot: Workprot,
  headers?: string[],
): exceljs.Workbook {
  const wb = new exceljs.Workbook();
  const sheet = wb.addWorksheet("wp");
  const columnDefinitions = new ColumnDefinitions();
  if (headers) {
    columnDefinitions.setNames(headers);
  }

  // Add header row.
  const headerRow = sheet.addRow(columnDefinitions.headers);
  headerRow.font = { bold: true };

  // Set column widths and styles.
  columnDefinitions.columns.forEach((col) => {
    const column = sheet.getColumn(col.index);
    column.width = col.width;
    column.alignment = { vertical: "top", horizontal: "left" };
  });

  // Add workprot entries as rows.
  workprot.entries.forEach((entry) => {
    const worklog = entry.logs.map((log) => `- ${log}`).join("\n");
    const rowData = [];
    rowData[columnDefinitions.project.index] = workprot.project;
    rowData[columnDefinitions.date.index] = entry.dateString;
    rowData[columnDefinitions.author.index] = workprot.author;
    rowData[columnDefinitions.duration.index] = entry.total;
    rowData[columnDefinitions.worklog.index] = worklog;
    const row = sheet.addRow(rowData);
    const cell = row.getCell(columnDefinitions.worklog.index);
    // Enable text wrap for worklog cells.
    cell.alignment = { wrapText: true };
  });

  return wb;
}
