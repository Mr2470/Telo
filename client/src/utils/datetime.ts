const MONTHS_SHORT = [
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

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * The backend stores `created_at` with `datetime.now().isoformat()`, which has no
 * timezone suffix and may carry more than three fractional digits. Parsing that
 * string with `new Date()` is unreliable on Hermes, so timestamps are parsed by
 * hand and interpreted as local time (matching how the server wrote them).
 */
const TIMESTAMP_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?(Z|[+-]\d{2}:?\d{2})?$/;

export function parseTimestamp(value?: string | null): Date | null {
  if (!value || typeof value !== "string") {
    return null;
  }

  const text = value.trim();

  if (!text) {
    return null;
  }

  const match = TIMESTAMP_PATTERN.exec(text);

  if (match) {
    const [, year, month, day, hour, minute, second, fraction, zone] = match;

    if (zone) {
      const parsed = new Date(text);

      return isNaN(parsed.getTime()) ? null : parsed;
    }

    const milliseconds = fraction
      ? Math.floor(Number(`0.${fraction}`) * 1000)
      : 0;

    const date = new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour ?? 0),
      Number(minute ?? 0),
      Number(second ?? 0),
      milliseconds,
    );

    return isNaN(date.getTime()) ? null : date;
  }

  const fallback = new Date(text);

  return isNaN(fallback.getTime()) ? null : fallback;
}

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/** `14:35` in the user's local time, or an empty string for invalid input. */
export function formatMessageTime(value?: string | null): string {
  const date = parseTimestamp(value);

  if (!date) {
    return "";
  }

  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Stable key used to group messages by calendar day. */
export function dayKey(value?: string | null): string | null {
  const date = parseTimestamp(value);

  if (!date) {
    return null;
  }

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "Today", "Yesterday", "27 Oct" or "27 Oct 2026" for date separators. */
export function formatDayLabel(value?: string | null): string {
  const date = parseTimestamp(value);

  if (!date) {
    return "";
  }

  const today = new Date();
  const yesterday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 1,
  );

  const key = dayKey(value);
  const todayKey = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(
    today.getDate(),
  )}`;
  const yesterdayKey = `${yesterday.getFullYear()}-${pad(
    yesterday.getMonth() + 1,
  )}-${pad(yesterday.getDate())}`;

  if (key === todayKey) {
    return "Today";
  }

  if (key === yesterdayKey) {
    return "Yesterday";
  }

  const label = `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;

  return date.getFullYear() === today.getFullYear()
    ? label
    : `${label} ${date.getFullYear()}`;
}

/**
 * Compact label for a conversation list: the time for messages from today,
 * "Yesterday", or a short date. Returns an empty string for invalid input.
 */
export function formatConversationTime(value?: string | null): string {
  const date = parseTimestamp(value);

  if (!date) {
    return "";
  }

  const today = new Date();
  const key = dayKey(value);
  const todayKey = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(
    today.getDate(),
  )}`;
  const yesterday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 1,
  );
  const yesterdayKey = `${yesterday.getFullYear()}-${pad(
    yesterday.getMonth() + 1,
  )}-${pad(yesterday.getDate())}`;

  if (key === todayKey) {
    return formatMessageTime(value);
  }

  if (key === yesterdayKey) {
    return "Yesterday";
  }

  const label = `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;

  return date.getFullYear() === today.getFullYear()
    ? label
    : `${label} ${date.getFullYear()}`;
}

/** "October 2026" — used for "Member since" rows. */
export function formatMonthYear(value?: string | null): string {
  const date = parseTimestamp(value);

  if (!date) {
    return "";
  }

  return `${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
}
