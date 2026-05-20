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

## Requirements

- [Bun](https://bun.sh) runtime

