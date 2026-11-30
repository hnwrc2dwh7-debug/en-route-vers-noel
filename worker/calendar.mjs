// This edition stays available after Christmas, without relocking in January.
export const CALENDAR_YEAR = 2026;
const START = Date.parse(`${CALENDAR_YEAR}-12-01T00:00:00+01:00`);
const DAY = 86_400_000;

export function calendarState(now = new Date()) {
  const timestamp = now.getTime();
  const unlockedDays = Math.max(0, Math.min(24, Math.floor((timestamp - START) / DAY) + 1));
  const today = timestamp >= START && timestamp < START + 24 * DAY ? unlockedDays : null;
  return {
    year: CALENDAR_YEAR,
    timezone: 'Europe/Paris',
    unlockedDays,
    today,
    serverNow: timestamp,
    nextUnlockAt: unlockedDays < 24 ? START + unlockedDays * DAY : null,
  };
}
