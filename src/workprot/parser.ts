import { StateMachine, type StateMachineDefinition } from "@initics/tsm";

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

interface TimeRange {
  start: string;
  end: string;
}

interface WorkEntry {
  checked: boolean;
  date: string;
  timeRanges: TimeRange[];
  logs: string[];
}

export type Workprot = WorkEntry[];

// Helper function to check if a string is a valid time range
function isTimeRange(content: string): boolean {
  // Match pattern: HH:MM (whitespace) dash/en-dash (whitespace) HH:MM
  const timeRangePattern = /^\s*\d+:\d+\s*[-–]\s*\d+:\d+\s*$/;
  return timeRangePattern.test(content);
}

export function parse(input: string): Workprot {
  const entries: WorkEntry[] = [];
  let currentEntry: WorkEntry | null = null;

  const sm = new StateMachine(stateMachineDefinition);
  let indentCount = 0;
  let buffer = "";
  let tempChecked = false;
  let tempDate = "";
  let dashIndex = -1; // Track position of dash in subitem content

  const len = input.length;

  for (let i = 0; i < len; i++) {
    const char = input[i]!;

    switch (sm.state) {
      case State.LINE_START:
        indentCount = 0;
        buffer = "";

        if (char === "\n") {
          // Empty line, stay in LINE_START
          break;
        } else if (char === " " || char === "\t") {
          indentCount++;
          sm.transition(State.INDENTATION);
        } else if (char === "-") {
          sm.transition(State.ENTRY_DASH);
        } else {
          sm.transition(State.SKIP_LINE);
        }
        break;

      case State.INDENTATION:
        if (char === " " || char === "\t") {
          indentCount++;
        } else if (char === "-") {
          if (indentCount > 0) {
            sm.transition(State.SUBITEM_DASH);
          } else {
            sm.transition(State.ENTRY_DASH);
          }
        } else if (char === "\n") {
          sm.transition(State.LINE_START);
        } else {
          sm.transition(State.SKIP_LINE);
        }
        break;

      case State.ENTRY_DASH:
        // After '-', skip spaces then look for '['
        if (char === " ") {
          // Skip spaces
        } else if (char === "[") {
          sm.transition(State.ENTRY_CHECKBOX);
        } else {
          // Not an entry, skip line
          sm.transition(State.SKIP_LINE);
        }
        break;

      case State.ENTRY_CHECKBOX:
        if (char === "x" || char === "X") {
          tempChecked = true;
        } else if (char === " ") {
          tempChecked = false;
        }
        // Look for ']'
        if (char === "]") {
          sm.transition(State.ENTRY_DATE);
          buffer = "";
        }
        break;

      case State.ENTRY_DATE:
        if (char === ":") {
          tempDate = buffer.trim();
          buffer = "";
          sm.transition(State.ENTRY_SEPARATOR);
        } else if (char === "\n") {
          // Malformed, skip
          sm.transition(State.LINE_START);
        } else if (char !== " " || buffer.length > 0) {
          // Only add to buffer if it's not leading space
          if (char !== " " || buffer.length > 0) {
            buffer += char;
          }
        }
        break;

      case State.ENTRY_SEPARATOR:
        // Skip everything after the colon until newline
        if (char === "\n") {
          // End of line, create entry
          currentEntry = {
            checked: tempChecked,
            date: tempDate,
            timeRanges: [],
            logs: [],
          };
          entries.push(currentEntry);
          sm.transition(State.LINE_START);
        }
        // Skip all other characters
        break;

      case State.SUBITEM_DASH:
        // After indented '-', skip spaces then read content
        if (char === " ") {
          // Skip spaces after dash
        } else if (char === "\n") {
          sm.transition(State.LINE_START);
        } else {
          buffer = char;
          dashIndex = -1; // Reset dash tracking for new subitem
          sm.transition(State.SUBITEM_CONTENT);
        }
        break;

      case State.SUBITEM_CONTENT:
        if (char === "\n") {
          if (currentEntry && buffer.trim()) {
            // Check if the content is a time range
            if (isTimeRange(buffer)) {
              // Find the dash separator to split start and end times
              const dashMatch = buffer.match(/([-–])/);
              if (dashMatch && dashMatch.index !== undefined) {
                const start = buffer.substring(0, dashMatch.index).trim();
                const end = buffer.substring(dashMatch.index + 1).trim();
                currentEntry.timeRanges.push({ start, end });
              }
            } else {
              // It's a work log
              currentEntry.logs.push(buffer.trim());
            }
          }
          buffer = "";
          dashIndex = -1;
          sm.transition(State.LINE_START);
        } else {
          buffer += char;
        }
        break;

      case State.SKIP_LINE:
        if (char === "\n") {
          sm.transition(State.LINE_START);
        }
        break;
    }
  }

  // Handle any remaining buffered content
  if (sm.state === State.SUBITEM_CONTENT && buffer.trim() && currentEntry) {
    if (isTimeRange(buffer)) {
      // Find the dash separator to split start and end times
      const dashMatch = buffer.match(/([-–])/);
      if (dashMatch && dashMatch.index !== undefined) {
        const start = buffer.substring(0, dashMatch.index).trim();
        const end = buffer.substring(dashMatch.index + 1).trim();
        currentEntry.timeRanges.push({ start, end });
      }
    } else {
      // It's a work log
      currentEntry.logs.push(buffer.trim());
    }
  }

  return entries;
}

export type { WorkEntry, TimeRange };
