import { describe, test, expect } from "bun:test";
import { parse } from "./parser";

describe("workprot parser", () => {
  test("parses basic entry with time range and work log", () => {
    const input = `- [ ] 2025-10-01:
    - 09:00 – 12:00
  test
    - Lorem-ipsum dolor sit amet.
    - Lorem ipsum dolor sit amet.`;

    const result = parse(input);

    expect(result).toHaveLength(1);
    expect(result[0]).toBeDefined();
    const entry = result[0]!;
    expect(entry.checked).toBe(false);
    expect(entry.date).toBe("2025-10-01");
    expect(entry.timeRanges).toHaveLength(1);
    expect(entry.timeRanges[0]).toEqual({
      start: "09:00",
      end: "12:00",
    });
    expect(entry.logs).toHaveLength(2);
    expect(entry.logs[0]).toBe("Lorem-ipsum dolor sit amet.");
    expect(entry.logs[1]).toBe("Lorem ipsum dolor sit amet.");
  });
});
