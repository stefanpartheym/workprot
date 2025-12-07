#! /usr/bin/env bun

import { basename, extname } from "path";
import { parseArgs } from "util";
import { parse as parseWorkprot } from "./src/workprot/parser";
import { serializeXlsxFile as serializeWorkbookXlsxFile } from "./src/workprot/serialize-xlsx";
import type { Workprot } from "./src/workprot/workprot";

function help(): void {
  console.log(`
Usage: TODO
`);
}

async function validateWorkprotSourcePath(
  path: string | undefined,
): Promise<string> {
  if (!path) {
    throw new Error("Missing workprot source path");
  } else if (!(await Bun.file(path).exists())) {
    throw new Error(`Workprot source file does not exist: ${path}`);
  } else {
    return path;
  }
}

async function parse(path: string): Promise<Workprot> {
  const workprotSource = await Bun.file(path).text();
  return parseWorkprot(workprotSource);
}

function prettyPrint(workprot: Workprot): void {
  const entries = workprot.entries.map((entry) => {
    const logs = entry.logs.map((log) => `- ${log}`).join("\n");
    const todoPrefix = entry.todo ? "> [!WARNING]\n> TODO\n" : "";
    const dateString = entry.dateString;
    return `## ${dateString} [${entry.total}h]:\n${todoPrefix}${logs}`;
  });
  const result = [`# ${workprot.project}`, `> Author: ${workprot.author}`]
    .concat(entries)
    .concat([`---`, `TOTAL: ${workprot.total}h`])
    .join("\n\n");
  console.log(result);
}

const commands = {
  parse: async (argPath: string | undefined) => {
    const path = await validateWorkprotSourcePath(argPath);
    const workprot = await parse(path);
    prettyPrint(workprot);
  },
  toXlsx: async (argPath: string | undefined, customHeader?: string) => {
    let header = ["Project", "Date", "Author", "Duration (h)", "Description"];
    if (customHeader) {
      header = customHeader.split(",");
    }
    const path = await validateWorkprotSourcePath(argPath);
    const workprot = await parse(path);
    serializeWorkbookXlsxFile(
      `${basename(path, extname(path))}.xlsx`,
      workprot,
      header,
    );
  },
};

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    args: Bun.argv,
    options: {
      header: {
        type: "string",
        short: "h",
        description: "Custom spreadsheet header (comma separated)",
      },
    },
    strict: true,
    allowPositionals: true,
  });

  const command = positionals[2];
  try {
    switch (command) {
      case "parse":
        await commands.parse(positionals[3]);
        break;

      case "to-xlsx":
        await commands.toXlsx(positionals[3], values.header);
        break;

      case undefined:
        help();
        break;

      default:
        console.error(`Unknown command: ${command}`);
        help();
        break;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`ERROR: Command "${command}" failed: ${message}`);
  }
}

await main();
