const SAO_PAULO_TIME_ZONE = "America/Sao_Paulo";

const saoPauloDateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: SAO_PAULO_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function isValidCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString().slice(0, 10) === value;
}

function zonedMidnight(date) {
  const [year, month, day] = date.split("-").map(Number);
  const desiredTime = new Date(0);
  desiredTime.setUTCFullYear(year, month - 1, day);
  desiredTime.setUTCHours(0, 0, 0, 0);
  const desiredTimestamp = desiredTime.getTime();
  let timestamp = desiredTimestamp;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const parts = Object.fromEntries(
      saoPauloDateTimeFormatter
        .formatToParts(timestamp)
        .filter(({ type }) => type !== "literal")
        .map(({ type, value }) => [type, Number(value)]),
    );
    const representedTime = new Date(0);
    representedTime.setUTCFullYear(parts.year, parts.month - 1, parts.day);
    representedTime.setUTCHours(parts.hour, parts.minute, parts.second, 0);
    timestamp += desiredTimestamp - representedTime.getTime();
  }

  return new Date(timestamp);
}

function nextCalendarDate(date) {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

export function getSaoPauloDayRange(date) {
  if (typeof date !== "string" || !isValidCalendarDate(date)) {
    const error = new Error(
      "Date must be a valid calendar date in YYYY-MM-DD format",
    );
    error.statusCode = 400;
    throw error;
  }

  return {
    $gte: zonedMidnight(date),
    $lt: zonedMidnight(nextCalendarDate(date)),
  };
}
