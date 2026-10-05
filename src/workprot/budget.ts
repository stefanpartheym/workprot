import type { Workprot } from "./workprot";

/**
 * Share of the budget that must be used before a projected overrun raises a
 * warning. Below it, the projection is too volatile to be meaningful.
 */
export const WARNING_MIN_SHARE = 0.5;

export type BudgetState = "unlimited" | "ok" | "warning" | "exceeded";

export interface BudgetReport {
  state: BudgetState;
  /** Budget in hours, `null` if unlimited. */
  budget: number | null;
  /** Hours logged so far. */
  total: number;
  /** `total / budget`, `null` if unlimited. */
  share: number | null;
  /** Calendar month of the workprot (`YYYY-MM`), `null` without entries. */
  month: string | null;
  /** Workdays (Mon to Fri) of the month. */
  workdays: number;
  /** Workdays of the month already covered by the log. */
  workdaysElapsed: number;
  /** Hours expected at month end at the current pace, `null` if unknown. */
  projection: number | null;
}

/**
 * Evaluates the monthly budget of a workprot at the given day.
 *
 * The month is the calendar month of the earliest entry. Entries after `today`
 * are ignored. Today counts as elapsed only once it has an entry, so a check
 * before logging the day does not dilute the pace.
 */
export function evaluateBudget(workprot: Workprot, today: Date): BudgetReport {
  const todayUtc = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  const entries = workprot.entries.filter((e) => e.date.getTime() <= todayUtc);
  const budget = workprot.budget;
  const total = round(entries.reduce((sum, entry) => sum + entry.total, 0));
  const share = budget === null ? null : total / budget;

  const firstDate = earliestEntryDate(workprot);
  if (!firstDate) {
    return {
      state: budget === null ? "unlimited" : "ok",
      budget,
      total,
      share,
      month: null,
      workdays: 0,
      workdaysElapsed: 0,
      projection: null,
    };
  }

  const year = firstDate.getUTCFullYear();
  const month = firstDate.getUTCMonth();
  const loggedDays = new Set(entries.map((e) => e.date.getTime()));

  let workdays = 0;
  let workdaysElapsed = 0;
  for (const day of daysOfMonth(year, month)) {
    if (!isWorkday(day)) continue;
    workdays++;
    const time = day.getTime();
    if (time < todayUtc || (time === todayUtc && loggedDays.has(time))) {
      workdaysElapsed++;
    }
  }

  const projection =
    workdaysElapsed > 0 ? round((total / workdaysElapsed) * workdays) : null;

  return {
    state: budgetState(budget, total, projection),
    budget,
    total,
    share,
    month: `${year}-${String(month + 1).padStart(2, "0")}`,
    workdays,
    workdaysElapsed,
    projection,
  };
}

function budgetState(
  budget: number | null,
  total: number,
  projection: number | null,
): BudgetState {
  if (budget === null) {
    return "unlimited";
  } else if (total > budget) {
    return "exceeded";
  } else if (
    projection !== null &&
    projection > budget &&
    total >= budget * WARNING_MIN_SHARE
  ) {
    return "warning";
  } else {
    return "ok";
  }
}

function earliestEntryDate(workprot: Workprot): Date | null {
  return workprot.entries.reduce<Date | null>(
    (min, entry) => (min === null || entry.date < min ? entry.date : min),
    null,
  );
}

function* daysOfMonth(year: number, month: number): Generator<Date> {
  for (
    let day = new Date(Date.UTC(year, month, 1));
    day.getUTCMonth() === month;
    day = new Date(Date.UTC(year, month, day.getUTCDate() + 1))
  ) {
    yield day;
  }
}

function isWorkday(day: Date): boolean {
  const weekday = day.getUTCDay();
  return weekday !== 0 && weekday !== 6;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
