import { describe, test, expect } from "bun:test";
import { evaluateBudget } from "./budget";
import { parse } from "./parser";

/**
 * Builds a workprot with one 8h entry per given day of September 2026
 * (22 workdays, starting on a Tuesday).
 */
function workprot(budget: number | null, days: number[]) {
  const frontmatter = budget === null ? "" : `---\nbudget: ${budget}\n---\n`;
  const entries = days
    .map((day) => {
      const date = `2026-09-${String(day).padStart(2, "0")}`;
      return `- [ ] ${date}:\n    - 09:00 - 17:00\n    - Lorem ipsum.`;
    })
    .join("\n");
  return parse(frontmatter + entries);
}

function september(day: number): Date {
  return new Date(2026, 8, day);
}

describe("evaluateBudget", () => {
  test("reports unlimited without budget but still projects", () => {
    const report = evaluateBudget(workprot(null, [1, 2]), september(2));

    expect(report.state).toBe("unlimited");
    expect(report.budget).toBeNull();
    expect(report.share).toBeNull();
    expect(report.total).toBe(16);
    expect(report.projection).toBe(176);
  });

  test("counts only Mon to Fri as workdays", () => {
    const report = evaluateBudget(workprot(60, [1]), september(1));

    expect(report.month).toBe("2026-09");
    expect(report.workdays).toBe(22);
  });

  test("warns when projection exceeds budget and half of it is used", () => {
    const report = evaluateBudget(workprot(60, [1, 2, 3, 4]), september(4));

    expect(report.state).toBe("warning");
    expect(report.total).toBe(32);
    expect(report.workdaysElapsed).toBe(4);
    expect(report.projection).toBe(176);
    expect(report.share).toBeCloseTo(32 / 60);
  });

  test("stays ok below half of the budget despite high projection", () => {
    const report = evaluateBudget(workprot(60, [1]), september(1));

    expect(report.state).toBe("ok");
    expect(report.projection).toBe(176);
  });

  test("stays ok when projection matches budget exactly", () => {
    // 11 of 22 workdays elapsed, 88h logged: projection 176h.
    const report = evaluateBudget(
      workprot(176, [1, 2, 3, 4, 7, 8, 9, 10, 11, 14, 15]),
      september(15),
    );

    expect(report.workdaysElapsed).toBe(11);
    expect(report.projection).toBe(176);
    expect(report.state).toBe("ok");
  });

  test("reports exceeded once total is above budget", () => {
    const report = evaluateBudget(
      workprot(60, [1, 2, 3, 4, 7, 8, 9, 10]),
      september(10),
    );

    expect(report.state).toBe("exceeded");
    expect(report.total).toBe(64);
  });

  test("counts today as elapsed only once it has an entry", () => {
    const report = evaluateBudget(workprot(60, [1, 2, 3, 4]), september(8));

    // Sep 1 to 4 and Mon Sep 7, Tue Sep 8 is not logged yet.
    expect(report.workdaysElapsed).toBe(5);
  });

  test("ignores entries after the given day", () => {
    const report = evaluateBudget(workprot(60, [1, 2, 3]), september(2));

    expect(report.total).toBe(16);
    expect(report.workdaysElapsed).toBe(2);
  });

  test("projects the total for a past month", () => {
    const report = evaluateBudget(workprot(60, [1, 2]), new Date(2026, 9, 15));

    expect(report.workdaysElapsed).toBe(22);
    expect(report.projection).toBe(16);
    expect(report.state).toBe("ok");
  });

  test("reports ok without entries", () => {
    const report = evaluateBudget(workprot(60, []), september(10));

    expect(report.state).toBe("ok");
    expect(report.month).toBeNull();
    expect(report.projection).toBeNull();
  });
});
