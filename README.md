# workprot

A tool to parse workprot (work protocol) files and export them to different formats (e.g., XLSX), or display summary statistics like total hours spent.

## Quick Start

```bash
bun install
bun run index.ts --help
```

## Installation

Build a standalone executable and install it to `~/.local/bin/workprot` using [mise](https://mise.jdx.dev):

```bash
mise run install
```

## Commands

| Command         | Description                                        |
| --------------- | -------------------------------------------------- |
| `parse <path>`  | Parse a workprot file and pretty print as markdown |
| `total <path>`  | Calculate total hours spent in a workprot file     |
| `budget <path>` | Check the monthly hour budget of a workprot file   |
| `xlsx <path>`   | Generate an XLSX file from a workprot file         |

## Example

```bash
bun run index.ts total ./my-workprot.md
```

## Budget

A workprot covers one calendar month (the month of its earliest entry). The optional frontmatter field `budget` sets the maximum hours for that month. Without it, the workprot is unlimited.

`workprot budget <path>` reports the logged hours and projects them to the end of the month based on the pace per workday (Mon to Fri, public holidays are not considered):

```
Month:      2026-09
Budget:     60h
Total:      34h (57%)
Workdays:   11/22
Projection: 68h
State:      WARNING
```

| State       | Condition                                                   | Exit code |
| ----------- | ----------------------------------------------------------- | --------- |
| `unlimited` | no `budget` in the frontmatter                              | 0         |
| `ok`        | none of the below                                           | 0         |
| `warning`   | projection above budget and at least 50% of the budget used | 2         |
| `exceeded`  | total above budget                                          | 3         |

Errors exit with 1. Options:

- `--json`: print the report as JSON
- `--date YYYY-MM-DD`: evaluate as of this day, later entries are ignored

Today counts as an elapsed workday only once it has an entry, so a check before logging the day does not dilute the pace.

## workprot Format

The workprot format is a custom markdown format used to make work protocols both human-readable and parsable.

A workprot file contains a header with project name and author, followed by dated entries with logged work.

### Example

```markdown
---
project: My Project
author: John Doe
budget: 60
---

- [ ] 2025-01-15:
  - 09:00 - 11:30
  - 13:30 - 18:30
  - Fixed login bug in auth module.
  - Meeting with DevOps team regarding deployment pipeline.

- [x] 2025-01-16:
  - 09:00 - 12:00
    > I only worked until 12 due to some hardware issues.
  - Implemented user dashboard.
  - @TODO: Add work logs for the remaining git commits today.
```

| Line                 | Meaning                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `---`                | YAML frontmatter delimiter                                                               |
| `project: ...`       | Project name                                                                             |
| `author: ...`        | Author of the workprot                                                                   |
| `budget: 60`         | Optional maximum hours per month, see [Budget](#budget)                                  |
| `- [ ] 2025-01-15:`  | Entry with unchecked checkbox and date                                                   |
| `- [x] 2025-01-16:`  | Entry with checked checkbox (completed)                                                  |
| `HH:MM - HH:MM`      | Time range (duration calculated automatically)                                           |
| `- Work description` | Work log entry                                                                           |
| `@TODO: ...`         | Marks entry as TODO, triggers warning                                                    |
| `> ...`              | Markdown blockquote/comment, ignored by parser, used for internal notes and explanations |

## Requirements

- [Bun](https://bun.sh) runtime
