import { describe, test, expect } from "bun:test";
import { parse } from "./parser";

describe("workprot parser", () => {
  test("parses basic entry with time range and work log", () => {
    const input = `- [ ] 2025-10-01:
    - 09:00 – 12:00
    - Lorem-ipsum dolor sit amet.
    - Lorem ipsum dolor sit amet.`;

    const result = parse(input);

    expect(result.total).toBe(3);
    expect(result.todo).toBe(false);
    expect(result.entries).toHaveLength(1);
    expect(result.entries[0]).toBeDefined();
    const entry = result.entries[0]!;
    expect(entry.checked).toBe(false);
    expect(entry.dateString).toStrictEqual("2025-10-01");
    expect(entry.todo).toBe(false);
    expect(entry.total).toBe(3);
    expect(entry.timeRanges).toHaveLength(1);
    expect(entry.timeRanges[0]).toStrictEqual({
      start: "09:00",
      end: "12:00",
      durationHours: 3,
    });
    expect(entry.logs).toHaveLength(2);
    expect(entry.logs[0]).toBe("Lorem-ipsum dolor sit amet.");
    expect(entry.logs[1]).toBe("Lorem ipsum dolor sit amet.");
  });

  test("parses entry ignoring comment", () => {
    const input = `- [ ] 2025-10-01:
    - 09:00 – 12:00
  test (<- this is like a comment und should be ignored)
    - Lorem ipsum dolor sit amet.`;

    const result = parse(input);

    expect(result.entries).toHaveLength(1);
    expect(result.entries[0]).toBeDefined();
    const entry = result.entries[0]!;
    expect(entry.logs).toHaveLength(1);
  });

  test("parses entry with todo marker", () => {
    const input = `- [ ] 2025-10-01:
    - 09:00 – 12:00
    - Lorem ipsum dolor sit amet.
    - @TODO`;

    const result = parse(input);

    expect(result.todo).toBe(true);
    expect(result.entries).toHaveLength(1);
    expect(result.entries[0]).toBeDefined();
    const entry = result.entries[0]!;
    expect(entry.todo).toBe(true);
  });

  test("parses entry with trailing newlines", () => {
    const input = `- [ ] 2025-10-01:
    - 09:00 – 12:00
    - Lorem ipsum dolor sit amet.\n\n\n`;

    const result = parse(input);

    expect(result.entries).toHaveLength(1);
    expect(result.entries[0]).toBeDefined();
    const entry = result.entries[0]!;
    expect(entry.checked).toBe(false);
    expect(entry.date).toStrictEqual(new Date("2025-10-01"));
    expect(entry.todo).toBe(false);
    expect(entry.total).toBe(3);
    expect(entry.timeRanges).toHaveLength(1);
    expect(entry.timeRanges[0]).toStrictEqual({
      start: "09:00",
      end: "12:00",
      durationHours: 3,
    });
    expect(entry.logs).toHaveLength(1);
    expect(entry.logs[0]).toBe("Lorem ipsum dolor sit amet.");
  });

  test("parses multiple entries with multiple time ranges and work logs", () => {
    const input = `
- [ ] 2025-10-01:
  - 09:00 – 12:00
  - 13:00 – 16:00
  - Lorem ipsum dolor sit amet.
  - Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
- [ ] 2025-10-02:
  - 09:15 – 11:00
  - 15:30 – 16:45
  - Lorem ipsum dolor sit amet.
  - Consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.
  - Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.
- [ ] 2025-10-06:
  - 09:00 – 12:00
  - 13:00 – 16:00
  - 20:15 – 22:00
  - Lorem ipsum dolor sit amet.
  - Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
`;

    const result = parse(input);

    expect(result.total).toBe(16.75);
    expect(result.todo).toBe(false);
    expect(result.entries).toHaveLength(3);
    expect(result.entries[0]).toBeDefined();
    expect(result.entries[1]).toBeDefined();
    expect(result.entries[2]).toBeDefined();
    const entry1 = result.entries[0]!;
    expect(entry1.checked).toBe(false);
    expect(entry1.date).toStrictEqual(new Date("2025-10-01"));
    expect(entry1.todo).toBe(false);
    expect(entry1.total).toBe(6);
    expect(entry1.timeRanges).toHaveLength(2);
    expect(entry1.logs).toHaveLength(2);
    const entry2 = result.entries[1]!;
    expect(entry2.checked).toBe(false);
    expect(entry2.date).toStrictEqual(new Date("2025-10-02"));
    expect(entry2.todo).toBe(false);
    expect(entry2.total).toBe(3);
    expect(entry2.timeRanges).toHaveLength(2);
    expect(entry2.logs).toHaveLength(3);
    const entry3 = result.entries[2]!;
    expect(entry3.checked).toBe(false);
    expect(entry3.date).toStrictEqual(new Date("2025-10-06"));
    expect(entry3.todo).toBe(false);
    expect(entry3.total).toBe(7.75);
    expect(entry3.timeRanges).toHaveLength(3);
    expect(entry3.logs).toHaveLength(2);
  });

  test("parses budget from frontmatter", () => {
    const input = `---
project: Lorem
author: Ipsum
budget: 60
---

- [ ] 2025-10-01:
    - 09:00 – 12:00`;

    const result = parse(input);

    expect(result.budget).toBe(60);
    expect(result.project).toBe("Lorem");
    expect(result.author).toBe("Ipsum");
  });

  test("treats missing budget as unlimited", () => {
    const input = `---
project: Lorem
---

- [ ] 2025-10-01:
    - 09:00 – 12:00`;

    expect(parse(input).budget).toBeNull();
  });

  test.each([
    ["60", 60],
    ["12.5", 12.5],
    [12.5, 12.5],
  ])("parses budget %p as %p hours", (budget, hours) => {
    const input = `---
budget: ${JSON.stringify(budget)}
---
`;

    expect(parse(input).budget).toBe(hours);
  });

  test.each([["abc"], [""], ["12h"], [0], [-5], [true]])(
    "rejects invalid budget %p",
    (budget) => {
    const input = `---
budget: ${JSON.stringify(budget)}
---
`;

      expect(() => parse(input)).toThrow("Invalid budget");
    },
  );
});
