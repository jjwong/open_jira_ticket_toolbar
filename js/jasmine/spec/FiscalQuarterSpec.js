import {
  formatQuarterStatus,
  formatQuarterTitle,
  getCurrentQuarter,
  getQuarterProgress,
} from "../../fiscalQuarter.js";

describe("fiscal quarter progress", function () {
  it("treats January 2 as day 2 of Q1", function () {
    const date = new Date(2027, 0, 2);
    const progress = getQuarterProgress(date);

    expect(getCurrentQuarter(date)).toBe(1);
    expect(progress.quarter).toBe(1);
    expect(progress.dayOfQuarter).toBe(2);
    expect(progress.daysInQuarter).toBe(90);
    expect(progress.daysLeft).toBe(88);
    expect(formatQuarterTitle(progress)).toBe("Q1 · Jan 1 – Mar 31");
    expect(formatQuarterStatus(progress)).toBe("Day 2 of 90 · 88 days left");
  });

  it("marks March 31 as the last day of Q1", function () {
    const progress = getQuarterProgress(new Date(2027, 2, 31));

    expect(progress.quarter).toBe(1);
    expect(progress.dayOfQuarter).toBe(90);
    expect(progress.daysLeft).toBe(0);
    expect(formatQuarterStatus(progress)).toBe("Day 90 of 90 · ends today");
  });

  it("starts Q2 on April 1", function () {
    const progress = getQuarterProgress(new Date(2027, 3, 1));

    expect(progress.quarter).toBe(2);
    expect(progress.dayOfQuarter).toBe(1);
    expect(progress.daysLeft).toBe(progress.daysInQuarter - 1);
    expect(formatQuarterTitle(progress)).toBe("Q2 · Apr 1 – Jun 30");
  });

  it("counts 91 days in Q1 of a leap year", function () {
    const progress = getQuarterProgress(new Date(2028, 1, 29));

    expect(progress.quarter).toBe(1);
    expect(progress.daysInQuarter).toBe(91);
    expect(progress.dayOfQuarter).toBe(60);
    expect(formatQuarterTitle(progress)).toBe("Q1 · Jan 1 – Mar 31");
  });

  it("marks December 31 as the last day of Q4", function () {
    const progress = getQuarterProgress(new Date(2027, 11, 31));

    expect(progress.quarter).toBe(4);
    expect(progress.daysLeft).toBe(0);
    expect(formatQuarterTitle(progress)).toBe("Q4 · Oct 1 – Dec 31");
    expect(formatQuarterStatus(progress)).toBe(
      "Day " + progress.daysInQuarter + " of " + progress.daysInQuarter + " · ends today"
    );
  });
});
