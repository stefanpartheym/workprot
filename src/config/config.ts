import type { TomlTable } from "smol-toml";

interface ConfigData {
  xlsx: {
    columns: ColumnDefinitions;
  };
}

export class Config {
  constructor(readonly data: ConfigData) {}

  static defaultConfigData(): ConfigData {
    return {
      xlsx: {
        columns: new ColumnDefinitions(
          new ColumnDefinition("Project", 1),
          new ColumnDefinition("Date", 2),
          new ColumnDefinition("Author", 3, 20),
          new ColumnDefinition("Duration (h)", 4),
          new ColumnDefinition("Description", 5, 100),
        ),
      },
    };
  }

  static default(): Config {
    return new Config(Config.defaultConfigData());
  }

  static fromTomlTable(data: TomlTable): Config {
    const result = Config.defaultConfigData();

    if (data.xlsx && typeof data.xlsx === "object") {
      const columns = (data.xlsx as TomlTable).columns;
      if (columns && typeof columns === "object") {
        const projectConfig = (columns as TomlTable).project as TomlTable;
        const dateConfig = (columns as TomlTable).date as TomlTable;
        const authorConfig = (columns as TomlTable).author as TomlTable;
        const durationConfig = (columns as TomlTable).duration as TomlTable;
        const worklogConfig = (columns as TomlTable).worklog as TomlTable;
        const cols = result.xlsx.columns;
        cols.project.name =
          (projectConfig?.name as string) || cols.project.name;
        cols.date.name = (dateConfig?.name as string) || cols.date.name;
        cols.author.name = (authorConfig?.name as string) || cols.author.name;
        cols.duration.name =
          (durationConfig?.name as string) || cols.duration.name;
        cols.worklog.name =
          (worklogConfig?.name as string) || cols.worklog.name;
      }
    }

    return new Config(result);
  }
}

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
  constructor(
    readonly project: ColumnDefinition,
    readonly date: ColumnDefinition,
    readonly author: ColumnDefinition,
    readonly duration: ColumnDefinition,
    readonly worklog: ColumnDefinition,
  ) {}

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
