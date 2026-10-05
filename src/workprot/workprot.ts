export class Workprot {
  constructor(
    readonly author: string,
    readonly project: string,
    readonly entries: WorkEntry[],
    /**
     * Maximum hours per calendar month, `null` if unlimited.
     */
    readonly budget: number | null = null,
  ) {}

  get total(): number {
    return this.entries.reduce((total, entry) => total + entry.total, 0);
  }

  get todo(): boolean {
    return this.entries.some((entry) => entry.todo);
  }
}

export class WorkEntry {
  constructor(
    readonly checked: boolean,
    readonly date: Date,
    readonly timeRanges: TimeRange[],
    readonly logs: string[],
  ) {}

  get total(): number {
    return this.timeRanges.reduce(
      (total, range) => total + range.durationHours,
      0,
    );
  }

  get todo(): boolean {
    return this.logs.some((log) => log.includes("@TODO"));
  }

  get dateString(): string {
    return this.date.toISOString().split("T")[0]!;
  }
}

export interface TimeRange {
  start: string;
  end: string;
  durationHours: number;
}
