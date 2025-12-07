export class Workprot {
  constructor(readonly entries: WorkEntry[]) {}

  get total(): number {
    return this.entries.reduce((total, entry) => total + entry.total, 0);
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
}

export interface TimeRange {
  start: string;
  end: string;
  durationHours: number;
}
