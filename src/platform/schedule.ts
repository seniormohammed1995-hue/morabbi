/**
 * Pure helpers for the Android scheduler (src/platform/native.ts).
 *
 * Android's repeating alarms are re-armed by the notification plugin as plain (non-wakeup)
 * alarms, which the phone holds back while it sleeps. So each daily reminder is scheduled
 * instead as separate one-off notifications for the next few days, each allowed to wake the
 * phone. The app re-schedules them every time it opens, so the window keeps moving forward.
 */

/** Days ahead each daily reminder is scheduled. Android allows about 500 alarms per app. */
export const DAILY_DAYS_AHEAD = 7

/** Native ids of the expanded daily reminders: BASE + day × STRIDE + the reminder's own id. */
export const EXPANDED_BASE = 2_000_000
const STRIDE = 10_000

export const isExpandedId = (id: number): boolean =>
  id >= EXPANDED_BASE && id < EXPANDED_BASE + STRIDE * 100

/** The reminder id (1000–7999) a native id stands for; other ids are returned as they are. */
export const reminderIdOf = (id: number): number => (isExpandedId(id) ? id % STRIDE : id)

export interface DailyAt {
  id: number
  hour: number
  minute: number
}

/** Every future time of each daily reminder over the next `days` days (today included). */
export function expandDaily<T extends DailyAt>(
  daily: T[],
  now: Date,
  days = DAILY_DAYS_AHEAD,
): Array<T & { nativeId: number; at: Date }> {
  const out: Array<T & { nativeId: number; at: Date }> = []
  for (let d = 0; d < days; d++)
    for (const n of daily) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, n.hour, n.minute)
      if (at <= now) continue
      out.push({ ...n, nativeId: EXPANDED_BASE + d * STRIDE + n.id, at })
    }
  return out
}
