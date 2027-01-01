export const VALID_FREQUENCIES = new Set(["interval", "hourly", "daily", "weekly"]);

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const getTimezoneParts = (date, timeZone = "Asia/Kolkata") => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });

  const parts = {};
  for (const part of formatter.formatToParts(date)) {
    parts[part.type] = part.value;
  }

  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekday: weekdayMap[parts.weekday] ?? 0,
  };
};

const zonedLocalToUtc = ({ year, month, day, hour, minute }, timeZone = "Asia/Kolkata") => {
  // Approximate UTC time, then adjust by the timezone's offset at that instant.
  const guessUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const actual = getTimezoneParts(new Date(guessUtc), timeZone);
  const actualAsUtc = Date.UTC(
    actual.year,
    actual.month - 1,
    actual.day,
    actual.hour,
    actual.minute,
    0,
    0,
  );
  const offsetMs = actualAsUtc - guessUtc;
  return new Date(guessUtc - offsetMs);
};

export const normalizeTimeOfDay = (value, fallback = "09:00") => {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return TIME_RE.test(trimmed) ? trimmed : fallback;
};

export const computeNextRunAt = (
  {
    frequency = "daily",
    intervalMinutes = 60,
    timeOfDay = "09:00",
    dayOfWeek = 1,
    timezone = "Asia/Kolkata",
  } = {},
  fromDate = new Date(),
) => {
  const base = fromDate instanceof Date ? fromDate : new Date(fromDate);
  const tz = typeof timezone === "string" && timezone.trim() ? timezone.trim() : "Asia/Kolkata";

  if (frequency === "interval") {
    const mins = Math.max(5, Math.min(1440, Number(intervalMinutes) || 60));
    return new Date(base.getTime() + mins * 60 * 1000);
  }

  if (frequency === "hourly") {
    const next = new Date(base.getTime());
    next.setUTCSeconds(0, 0);
    next.setUTCMinutes(0);
    next.setUTCHours(next.getUTCHours() + 1);
    return next;
  }

  const normalizedTime = normalizeTimeOfDay(timeOfDay, "09:00");
  const [targetHour, targetMinute] = normalizedTime.split(":").map(Number);
  const localNow = getTimezoneParts(base, tz);

  if (frequency === "weekly") {
    const targetDay = Number.isInteger(Number(dayOfWeek))
      ? Math.max(0, Math.min(6, Number(dayOfWeek)))
      : 1;
    let deltaDays = (targetDay - localNow.weekday + 7) % 7;
    let candidate = zonedLocalToUtc(
      {
        year: localNow.year,
        month: localNow.month,
        day: localNow.day + deltaDays,
        hour: targetHour,
        minute: targetMinute,
      },
      tz,
    );
    if (candidate.getTime() <= base.getTime()) {
      candidate = zonedLocalToUtc(
        {
          year: localNow.year,
          month: localNow.month,
          day: localNow.day + deltaDays + 7,
          hour: targetHour,
          minute: targetMinute,
        },
        tz,
      );
    }
    return candidate;
  }

  // daily
  let candidate = zonedLocalToUtc(
    {
      year: localNow.year,
      month: localNow.month,
      day: localNow.day,
      hour: targetHour,
      minute: targetMinute,
    },
    tz,
  );
  if (candidate.getTime() <= base.getTime()) {
    candidate = zonedLocalToUtc(
      {
        year: localNow.year,
        month: localNow.month,
        day: localNow.day + 1,
        hour: targetHour,
        minute: targetMinute,
      },
      tz,
    );
  }
  return candidate;
};

export const sanitizeSchedulePayload = (body = {}) => {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const frequency = VALID_FREQUENCIES.has(body.frequency) ? body.frequency : "daily";
  const intervalMinutes = Math.max(5, Math.min(1440, Number(body.intervalMinutes) || 60));
  const timeOfDay = normalizeTimeOfDay(body.timeOfDay, "09:00");
  const dayOfWeek = Math.max(0, Math.min(6, Number(body.dayOfWeek ?? 1) || 0));
  const timezone =
    typeof body.timezone === "string" && body.timezone.trim()
      ? body.timezone.trim()
      : "Asia/Kolkata";
  const enabled = typeof body.enabled === "boolean" ? body.enabled : true;

  if (!name) return { error: "Schedule name is required" };
  if (!prompt) return { error: "Prompt is required" };
  if (name.length > 100) return { error: "Schedule name must be 100 characters or less" };
  if (prompt.length > 2000) return { error: "Prompt must be 2000 characters or less" };

  return {
    data: {
      name,
      prompt,
      agentId: body.agentId || null,
      frequency,
      intervalMinutes,
      timeOfDay,
      dayOfWeek,
      timezone,
      enabled,
    },
  };
};
