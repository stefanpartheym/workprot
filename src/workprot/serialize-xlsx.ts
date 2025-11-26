import * as xlsx from "xlsx";
import type { WorkEntry, Workprot } from "./parser";

export function serializeXlsxFile(
  path: string,
  workprot: WorkEntry[],
  headers: string[],
  task: string,
  author: string,
): void {
  const wb = serializeXlsx(workprot, headers, task, author);
  xlsx.writeFile(wb, path);
}

export function serializeXlsx(
  workprot: Workprot,
  headers: string[],
  task: string,
  author: string,
): xlsx.WorkBook {
  // TODO: Calculate work duration.
  const hours = 0;
  const sheetHeader = [headers] as any[];
  const sheetData = workprot.map((entry) => {
    return [
      task,
      entry.date,
      author,
      hours,
      entry.logs.map((log) => `• ${log}`).join("\n"),
    ];
  });
  const sheet = xlsx.utils.aoa_to_sheet(sheetHeader.concat(sheetData));
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, sheet, "wp");

  return wb;
}
