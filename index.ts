#! /usr/bin/env bun

import cac from "cac";
import { basename, extname } from "path";
import packageJson from "./package.json" with { type: "json" };
import { parse as parseWorkprot } from "./src/workprot/parser";
import { serializeXlsxFile as serializeWorkbookXlsxFile } from "./src/workprot/serialize-xlsx";
import type { Workprot } from "./src/workprot/workprot";
import { loadConfig } from "./src/config";
import type { Config } from "./src/config/config";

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
  total: async (argPath: string | undefined) => {
    const path = await validateWorkprotSourcePath(argPath);
    const workprot = await parse(path);
    if (workprot.todo) {
      console.warn("WARN: Workprot contains TODO entries.");
    }
    console.log(workprot.total);
  },
  toXlsx: async (config: Config, argPath: string | undefined) => {
    const path = await validateWorkprotSourcePath(argPath);
    const workprot = await parse(path);
    if (workprot.todo) {
      console.warn("WARN: Workprot contains TODO entries.");
    }
    serializeWorkbookXlsxFile(
      config,
      `${basename(path, extname(path))}.xlsx`,
      workprot,
    );
  },
};

async function main(): Promise<void> {
  const config = await loadConfig(process.cwd());

  const cli = cac("workprot");
  cli.version((packageJson as any).version || "0.0.0");
  cli.command("").action(() => cli.outputHelp());
  cli
    .command(
      "parse <path>",
      "Parse a workprot source file and pretty print as markdown",
    )
    .action(commands.parse);
  cli
    .command(
      "total <path>",
      "Calculates the total hours of work spent in a workprot source file",
    )
    .action(commands.total);
  cli
    .command("xlsx <path>", "Generate xlsx file from workprot source file")
    .action((argPath) => commands.toXlsx(config, argPath));
  cli.help();
  cli.parse();
}

await main();
