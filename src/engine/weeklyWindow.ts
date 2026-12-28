/**
 * Weekly Leaderboard Window Calculator — Malaysia Time (MYT, UTC+8).
 *
 * Weekly competition runs Monday 00:00:00 MYT through Sunday 23:59:59.999 MYT.
 * Uses pure UTC+8 arithmetic (Malaysia does not observe daylight saving time) so
 * client and Cloudflare Worker compute identical week keys and countdowns.
 */

export const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface WeeklyWindowInfo {
  /** YYYY-MM-DD of the Monday starting this MYT week */
  weekKey: string;
  /** YYYY-MM-DD of the previous MYT week's Monday */
  previousWeekKey: string;
  /** Epoch ms of Monday 00:00:00 MYT */
  startsAtMs: number;
  /** Epoch ms of next Monday 00:00:00 MYT (reset boundary) */
  endsAtMs: number;
  /** Milliseconds remaining until weekly reset */
  msRemaining: number;
}

function formatUtcDateKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function getMalaysiaWeeklyWindow(nowMs: number = Date.now()): WeeklyWindowInfo {
  const mytShifted = nowMs + MYT_OFFSET_MS;
  const mytDate = new Date(mytShifted);
  // getUTCDay(): 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const dayOfWeek = mytDate.getUTCDay();
  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  const startOfMytDay = Date.UTC(
    mytDate.getUTCFullYear(),
    mytDate.getUTCMonth(),
    mytDate.getUTCDate(),
  );
  const mondayMytShifted = startOfMytDay - daysSinceMonday * DAY_MS;
  const prevMondayMytShifted = mondayMytShifted - 7 * DAY_MS;
  const nextMondayMytShifted = mondayMytShifted + 7 * DAY_MS;

  const startsAtMs = mondayMytShifted - MYT_OFFSET_MS;
  const endsAtMs = nextMondayMytShifted - MYT_OFFSET_MS;

  return {
    weekKey: formatUtcDateKey(mondayMytShifted),
    previousWeekKey: formatUtcDateKey(prevMondayMytShifted),
    startsAtMs,
    endsAtMs,
    msRemaining: Math.max(0, endsAtMs - nowMs),
  };
}

export function formatWeeklyCountdown(msRemaining: number): string {
  const totalMinutes = Math.max(0, Math.floor(msRemaining / 60_000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
