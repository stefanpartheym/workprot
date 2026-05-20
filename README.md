# workprot

A tool to parse workprot (work protocol) files and export them to different formats (e.g., XLSX), or display summary statistics like total hours spent.

## Quick Start

```bash
bun install
bun run index.ts --help
```

## Commands

| Command        | Description                                        |
| -------------- | -------------------------------------------------- |
| `parse <path>` | Parse a workprot file and pretty print as markdown |
| `total <path>` | Calculate total hours spent in a workprot file     |
| `xlsx <path>`  | Generate an XLSX file from a workprot file         |

## Example

```bash
bun run index.ts total ./my-workprot.md
```

## workprot Format

The workprot format is a custom markdown format used to make work protocols both human-readable and parsable.

A workprot file contains a header with project name and author, followed by dated entries with logged work.

### Example

```markdown
---
project: My Project
author: John Doe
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
| `- [ ] 2025-01-15:`  | Entry with unchecked checkbox and date                                                   |
| `- [x] 2025-01-16:`  | Entry with checked checkbox (completed)                                                  |
| `HH:MM - HH:MM`      | Time range (duration calculated automatically)                                           |
| `- Work description` | Work log entry                                                                           |
| `@TODO: ...`         | Marks entry as TODO, triggers warning                                                    |
| `> ...`              | Markdown blockquote/comment, ignored by parser, used for internal notes and explanations |

## Requirements

- [Bun](https://bun.sh) runtime
