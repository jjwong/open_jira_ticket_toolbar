// Pure calendar-quarter helpers for the popup.
// No chrome APIs here, so the specs can import it directly.

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function daysBetween(start, end) {
  const ms = startOfLocalDay(end) - startOfLocalDay(start);
  return Math.round(ms / 86400000);
}

function getCurrentQuarter(date) {
  const month = date.getMonth() + 1;
  return Math.ceil(month / 3);
}

function getQuarterBounds(date) {
  const quarter = getCurrentQuarter(date);
  const startMonth = (quarter - 1) * 3;
  const start = new Date(date.getFullYear(), startMonth, 1);
  const end = new Date(date.getFullYear(), startMonth + 3, 0);
  return { quarter, start, end };
}

function getQuarterProgress(date) {
  const today = startOfLocalDay(date);
  const bounds = getQuarterBounds(today);
  const dayOfQuarter = daysBetween(bounds.start, today) + 1;
  const daysInQuarter = daysBetween(bounds.start, bounds.end) + 1;
  const daysLeft = daysInQuarter - dayOfQuarter;
  const percent = Math.round((dayOfQuarter / daysInQuarter) * 100);

  return {
    quarter: bounds.quarter,
    start: bounds.start,
    end: bounds.end,
    dayOfQuarter,
    daysInQuarter,
    daysLeft,
    percent,
  };
}

function formatMonthDay(date) {
  return MONTH_LABELS[date.getMonth()] + " " + date.getDate();
}

function formatQuarterTitle(progress) {
  return (
    "Q" +
    progress.quarter +
    " · " +
    formatMonthDay(progress.start) +
    " – " +
    formatMonthDay(progress.end)
  );
}

function formatQuarterStatus(progress) {
  const dayPart =
    "Day " + progress.dayOfQuarter + " of " + progress.daysInQuarter;
  if (progress.daysLeft === 0) {
    return dayPart + " · ends today";
  }
  if (progress.daysLeft === 1) {
    return dayPart + " · 1 day left";
  }
  return dayPart + " · " + progress.daysLeft + " days left";
}

export {
  getCurrentQuarter,
  getQuarterProgress,
  formatQuarterTitle,
  formatQuarterStatus,
};
