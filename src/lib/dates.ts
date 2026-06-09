export type CalendarView = "day" | "week" | "month";

const DAY_MS = 24 * 60 * 60 * 1000;

export function toDateInputValue(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function toDateTimeInputValue(date: Date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

export function startOfWeek(date: Date) {
  const day = date.getDay() || 7;
  return startOfDay(addDays(date, 1 - day));
}

export function getVisibleDays(anchor: Date, view: CalendarView) {
  if (view === "day") return [startOfDay(anchor)];

  if (view === "week") {
    const start = startOfWeek(anchor);
    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
  }

  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const offset = first.getDay();
  const gridStart = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
}

export function visibleRange(anchor: Date, view: CalendarView) {
  const days = getVisibleDays(anchor, view);
  return {
    start: days[0],
    end: addDays(days[days.length - 1], 1),
  };
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).format(date);
}

export function formatTime(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function minutesFromDayStart(date: Date) {
  return date.getHours() * 60 + date.getMinutes();
}

export function clampMinutes(minutes: number, min: number, max: number) {
  return Math.min(Math.max(minutes, min), max);
}

export function roundToFiveMinutes(minutes: number) {
  return Math.round(minutes / 5) * 5;
}

export function dateWithMinutes(day: Date, minutes: number) {
  const date = startOfDay(day);
  date.setMinutes(minutes);
  return date;
}
