import { StateMachine, type StateMachineDefinition } from "@initics/tsm";
import matter from "gray-matter";
import { Workprot, WorkEntry, type TimeRange } from "./workprot";

export function parse(input: string): Workprot {
  const parser = new WorkprotParser();
  return parser.parse(input);
}

// State constants
const State = {
  LINE_START: "line_start",
  INDENTATION: "indentation",
  ENTRY_DASH: "entry_dash",
  ENTRY_CHECKBOX: "entry_checkbox",
  ENTRY_DATE: "entry_date",
  ENTRY_SEPARATOR: "entry_separator",
  SUBITEM_DASH: "subitem_dash",
  SUBITEM_CONTENT: "subitem_content",
  SKIP_LINE: "skip_line",
} as const;

// Define valid state transitions
const stateMachineDefinition: StateMachineDefinition = {
  initial: State.LINE_START,
  transitions: [
    // From LINE_START
    { from: State.LINE_START, to: State.INDENTATION },
    { from: State.LINE_START, to: State.ENTRY_DASH },
    { from: State.LINE_START, to: State.SKIP_LINE },

    // From INDENTATION
    { from: State.INDENTATION, to: State.INDENTATION },
    { from: State.INDENTATION, to: State.SUBITEM_DASH },
    { from: State.INDENTATION, to: State.ENTRY_DASH },
    { from: State.INDENTATION, to: State.LINE_START },
    { from: State.INDENTATION, to: State.SKIP_LINE },

    // From ENTRY_DASH
    { from: State.ENTRY_DASH, to: State.ENTRY_CHECKBOX },
    { from: State.ENTRY_DASH, to: State.SKIP_LINE },

    // From ENTRY_CHECKBOX
    { from: State.ENTRY_CHECKBOX, to: State.ENTRY_DATE },

    // From ENTRY_DATE
    { from: State.ENTRY_DATE, to: State.ENTRY_SEPARATOR },
    { from: State.ENTRY_DATE, to: State.LINE_START },

    // From ENTRY_SEPARATOR
    { from: State.ENTRY_SEPARATOR, to: State.LINE_START },

    // From SUBITEM_DASH
    { from: State.SUBITEM_DASH, to: State.SUBITEM_CONTENT },
    { from: State.SUBITEM_DASH, to: State.LINE_START },

    // From SUBITEM_CONTENT
    { from: State.SUBITEM_CONTENT, to: State.LINE_START },

    // From SKIP_LINE
    { from: State.SKIP_LINE, to: State.LINE_START },
  ],
};

export class WorkprotParser {
  private sm = new StateMachine(stateMachineDefinition);
  private indentCount = 0;
  private buffer = "";
  private tempChecked = false;
  private tempDate = "";

  parse(input: string): Workprot {
    const workprotBuilder = new WorkprotBuilder();
    const { content, data } = matter(input);
    const len = content.length;
    workprotBuilder.setAuthor(data.author);
    workprotBuilder.setProject(data.project);
    workprotBuilder.setBudget(data.budget);

    for (let i = 0; i < len; i++) {
      const char = content[i]!;

      switch (this.sm.state) {
        case State.LINE_START:
          this.indentCount = 0;
          this.buffer = "";

          if (char === "\n") {
            // Empty line, stay in LINE_START state.
            break;
          } else if (char === " " || char === "\t") {
            this.indentCount++;
            this.sm.transition(State.INDENTATION);
          } else if (char === "-") {
            this.sm.transition(State.ENTRY_DASH);
          } else {
            this.sm.transition(State.SKIP_LINE);
          }
          break;

        case State.INDENTATION:
          if (char === " " || char === "\t") {
            this.indentCount++;
          } else if (char === "-") {
            if (this.indentCount > 0) {
              this.sm.transition(State.SUBITEM_DASH);
            } else {
              this.sm.transition(State.ENTRY_DASH);
            }
          } else if (char === "\n") {
            this.sm.transition(State.LINE_START);
          } else {
            this.sm.transition(State.SKIP_LINE);
          }
          break;

        case State.ENTRY_DASH:
          // After '-', skip spaces then look for '['
          if (char === " ") {
            // Skip spaces
          } else if (char === "[") {
            this.sm.transition(State.ENTRY_CHECKBOX);
          } else {
            // Not an entry, skip line
            this.sm.transition(State.SKIP_LINE);
          }
          break;

        case State.ENTRY_CHECKBOX:
          if (char === "x" || char === "X") {
            this.tempChecked = true;
          } else if (char === " ") {
            this.tempChecked = false;
          }
          // Look for ']'
          if (char === "]") {
            this.sm.transition(State.ENTRY_DATE);
            this.buffer = "";
          }
          break;

        case State.ENTRY_DATE:
          if (char === ":") {
            this.tempDate = this.buffer.trim();
            this.buffer = "";
            this.sm.transition(State.ENTRY_SEPARATOR);
          } else if (char === "\n") {
            // Malformed, skip
            this.sm.transition(State.LINE_START);
          } else if (char !== " " || this.buffer.length > 0) {
            // Only add to buffer if it's not leading space
            if (char !== " " || this.buffer.length > 0) {
              this.buffer += char;
            }
          }
          break;

        case State.ENTRY_SEPARATOR:
          // Skip everything after the colon until newline
          if (char === "\n") {
            // End of line, create new entry.
            workprotBuilder.addEntry();
            workprotBuilder.entry.setChecked(this.tempChecked);
            workprotBuilder.entry.setDate(this.tempDate);
            this.sm.transition(State.LINE_START);
          }
          // Skip all other characters
          break;

        case State.SUBITEM_DASH:
          // After indented '-', skip spaces then read content
          if (char === " ") {
            // Skip spaces after dash
          } else if (char === "\n") {
            this.sm.transition(State.LINE_START);
          } else {
            this.buffer = char;
            this.sm.transition(State.SUBITEM_CONTENT);
          }
          break;

        case State.SUBITEM_CONTENT:
          if (char === "\n") {
            // Subitem content terminates with newline.
            this.flushSubItemContent(workprotBuilder);
            // Transition to next state.
            this.sm.transition(State.LINE_START);
          } else {
            this.buffer += char;
            if (i === len - 1) {
              // Subitem content terminates with last character in input.
              this.flushSubItemContent(workprotBuilder);
            }
          }
          break;

        case State.SKIP_LINE:
          if (char === "\n") {
            this.sm.transition(State.LINE_START);
          }
          break;
      }
    }

    return workprotBuilder.build();
  }

  //----------------------------------------------------------------------------

  private flushSubItemContent(workprotBuilder: WorkprotBuilder) {
    if (workprotBuilder.hasEntries && this.buffer.trim() !== "") {
      // TODO: Trim buffer content.
      this.parseSubItemContent(this.buffer, workprotBuilder.entry);
    }
    this.buffer = "";
  }

  private parseSubItemContent(
    buffer: string,
    workEntryBuilder: WorkEntryBuilder,
  ): void {
    // Subitem content can be either a time range or a work log.
    if (this.isTimeRange(buffer)) {
      // Time range
      const dashMatch = buffer.match(/([-–])/);
      if (dashMatch && dashMatch.index !== undefined) {
        const start = buffer.substring(0, dashMatch.index).trim();
        const end = buffer.substring(dashMatch.index + 1).trim();
        workEntryBuilder.addTimeRange(start, end);
      }
    } else {
      // Work log
      workEntryBuilder.addLog(buffer.trim());
    }
  }

  /**
   * Check if a string is a valid time range.
   */
  private isTimeRange(content: string): boolean {
    // Match pattern: HH:MM (whitespace) dash/en-dash (whitespace) HH:MM
    const timeRangePattern = /^\s*\d+:\d+\s*[-–]\s*\d+:\d+\s*$/;
    return timeRangePattern.test(content);
  }
}

class WorkprotBuilder {
  private author: string = "";
  private project: string = "";
  private budget: number | null = null;
  private entries: WorkEntryBuilder[] = [];

  get hasEntries(): boolean {
    return this.entries.length > 0;
  }

  get entry(): WorkEntryBuilder {
    if (this.hasEntries) {
      return this.entries[this.entries.length - 1]!;
    } else {
      throw new Error("No entry");
    }
  }

  setAuthor(author: string | null | undefined): void {
    this.author = author || "";
  }

  setProject(project: string | null | undefined): void {
    this.project = project || "";
  }

  setBudget(budget: unknown): void {
    if (budget === null || budget === undefined) {
      this.budget = null;
      return;
    }
    // Quoted YAML values such as `budget: "60"` arrive as strings.
    const hours =
      typeof budget === "string" && budget.trim() !== ""
        ? Number(budget)
        : budget;
    if (typeof hours === "number" && Number.isFinite(hours) && hours > 0) {
      this.budget = hours;
    } else {
      throw new Error(
        `Invalid budget in frontmatter: ${JSON.stringify(budget)} (expected a positive number of hours)`,
      );
    }
  }

  addEntry(): void {
    this.entries.push(new WorkEntryBuilder());
  }

  build(): Workprot {
    return new Workprot(
      this.author,
      this.project,
      this.entries.map((entry) => entry.build()),
      this.budget,
    );
  }
}

class WorkEntryBuilder {
  private checked: boolean = false;
  private date: Date | null = null;
  private timeRanges: TimeRange[] = [];
  private logs: string[] = [];

  setChecked(checked: boolean): void {
    this.checked = checked;
  }

  setDate(date: string): void {
    this.date = new Date(date);
  }

  addTimeRange(start: string, end: string): void {
    this.timeRanges.push(this.parseTimeRange(start, end));
  }

  addLog(log: string): void {
    this.logs.push(log);
  }

  build(): WorkEntry {
    if (!this.date) {
      throw new Error("Date is required");
    }
    return new WorkEntry(this.checked, this.date, this.timeRanges, this.logs);
  }

  private parseTimeRange(start: string, end: string): TimeRange {
    const startTokens = start.split(":");
    const startHours = Number(startTokens[0]);
    const startMinutes = Number(startTokens[1]);
    const endTokens = end.split(":");
    const endHours = Number(endTokens[0]);
    const endMinutes = Number(endTokens[1]);
    const startDate = new Date().setHours(startHours, startMinutes);
    const endDate = new Date().setHours(endHours, endMinutes);
    const rawDuration = (endDate - startDate) / 1000 / 60 / 60;
    const decimalFactor = 100; // Round to two decimal places.
    const duration = Math.round(rawDuration * decimalFactor) / decimalFactor;
    return { start, end, durationHours: duration };
  }
}
