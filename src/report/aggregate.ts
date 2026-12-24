import { EGO_STATES, TIME_MODES, type DailyCheckin, type EgoState, type TimeMode } from './types';

export const mean = (xs: (number | null | undefined)[]): number | null => {
  const v = xs.filter((x): x is number => x != null && Number.isFinite(x));
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};
export const round1 = (x: number | null) => (x == null ? null : Math.round(x * 10) / 10);

export interface ReportData {
  daysLogged: number; daysInPeriod: number;
  moodMean: number | null; anxietyMean: number | null; anxietyPeakMean: number | null;
  sleepMean: number | null; panicTotal: number; panicDays: number;
  bestDay: DailyCheckin | null; worstDay: DailyCheckin | null;
  timeAvgHours: Record<TimeMode, number | null>;
  timePct: Record<TimeMode, number | null>;
  egogramMean: Record<EgoState, number | null>; // independent 0-4 means, NOT normalised
  egogramDays: number;
  egogramStateDays: Record<EgoState, number>;
  avoidanceDays: number; approachDays: number;
  beliefDrop: number | null;
  topPlaces: [string, number][]; topSensations: [string, number][]; topHelped: [string, number][];
}

const topCounts = (items: (string | undefined)[], n = 3): [string, number][] => {
  const m = new Map<string, number>();
  items.forEach((i) => { if (i) m.set(i, (m.get(i) ?? 0) + 1); });
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
};

export function aggregate(checkins: DailyCheckin[], daysInPeriod: number): ReportData {
  const byDate = new Map<string, DailyCheckin>();
  [...checkins].sort((a, b) => a.date.localeCompare(b.date)).forEach((c) => byDate.set(c.date, c));
  const sorted = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const withMood = sorted.filter((c) => c.mood != null);
  const timeAvgHours = {} as Record<TimeMode, number | null>;
  const timePct = {} as Record<TimeMode, number | null>;
  for (const mode of TIME_MODES) {
    const days = sorted.filter((c) => c.timeStructuring);
    timeAvgHours[mode] = days.length ? mean(days.map((c) => c.timeStructuring!.allocations[mode] / 60)) : null;
    timePct[mode] = days.length
      ? mean(days.map((c) => (c.timeStructuring!.wakingMinutes ? (c.timeStructuring!.allocations[mode] / c.timeStructuring!.wakingMinutes) * 100 : null)))
      : null;
  }
  const egogramMean = {} as Record<EgoState, number | null>;
  for (const s of EGO_STATES) {
    egogramMean[s] = mean(sorted.flatMap((c) => (c.egogram?.answers ?? []).filter((a) => a.state === s).map((a) => a.value)));
  }
  const egogramDays = sorted.filter((c) => c.egogram?.answers.some((a) => a.value != null)).length;
  const egogramStateDays = Object.fromEntries(
    EGO_STATES.map((s) => [s, sorted.filter((c) => c.egogram?.answers.some((a) => a.state === s && a.value != null)).length]),
  ) as Record<EgoState, number>;
  const eps = sorted.flatMap((c) => c.episodes);
  return {
    daysLogged: sorted.length, daysInPeriod,
    moodMean: mean(sorted.map((c) => c.mood)),
    anxietyMean: mean(sorted.map((c) => c.anxietyAvg)),
    anxietyPeakMean: mean(sorted.map((c) => c.anxietyPeak)),
    sleepMean: mean(sorted.map((c) => c.sleepHours)),
    panicTotal: sorted.reduce((a, c) => a + c.panicCount, 0),
    panicDays: sorted.filter((c) => c.panicCount > 0).length,
    bestDay: withMood.length ? withMood.reduce((a, b) => ((b.mood ?? -1) > (a.mood ?? -1) ? b : a)) : null,
    worstDay: withMood.length ? withMood.reduce((a, b) => ((b.mood ?? 99) < (a.mood ?? 99) ? b : a)) : null,
    timeAvgHours, timePct, egogramMean, egogramDays, egogramStateDays,
    avoidanceDays: sorted.filter((c) => c.avoidance).length,
    approachDays: sorted.filter((c) => c.approach).length,
    beliefDrop: mean(eps.map((e) => (e.beliefBefore != null && e.beliefAfter != null ? e.beliefBefore - e.beliefAfter : null))),
    topPlaces: topCounts(eps.map((e) => e.place)),
    topSensations: topCounts(eps.map((e) => e.sensation)),
    topHelped: topCounts(eps.map((e) => e.whatHelped)),
  };
}

/** Egogram bars only with enough days: ≥5 of last 7 (brief round 2). */
export const egogramBarsReady = (d: ReportData) => d.egogramDays >= 5;
