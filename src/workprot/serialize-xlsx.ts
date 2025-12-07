import * as xlsx from "xlsx";
import type { Workprot } from "./workprot";

export function serializeXlsxFile(
  path: string,
  workprot: Workprot,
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
  const sheetHeader = [headers] as any[];
  const sheetData = workprot.entries.map((entry) => {
    return [
      task,
      entry.date,
      author,
      entry.total,
      entry.logs.map((log) => `• ${log}`).join("\n"),
    ];
  });
  const sheet = xlsx.utils.aoa_to_sheet(sheetHeader.concat(sheetData));
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, sheet, "wp");

  return wb;
}
