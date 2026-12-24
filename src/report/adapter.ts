/**
 * Adapter: Phase 1 stored DailyCheckIn (src/lib/checkin.ts) → report
 * DailyCheckin (src/report/types.ts). Missing stays null, never zero.
 */
import {
  EGOGRAM_ITEMS,
  TIME_CATEGORIES,
  dayIndex,
  wakingHours,
  type DailyCheckIn,
} from '../lib/checkin';
import type { DailyCheckin, TimeMode } from './types';

const CAFFEINE = { '': null, none: 'none', usual: 'one', more: 'twoPlus' } as const;

export function toReportCheckin(c: DailyCheckIn): DailyCheckin {
  const allocations = Object.fromEntries(
    TIME_CATEGORIES.map((t) => [t.id, Math.round((c.time[t.id] || 0) * 60)]),
  ) as Record<TimeMode, number>;
  const answers = Object.entries(c.egogram)
    .map(([questionId, value]) => {
      const item = EGOGRAM_ITEMS.find((i) => i.id === questionId);
      return item ? { questionId, state: item.state, value } : null;
    })
    .filter((a): a is NonNullable<typeof a> => a !== null);
  const p = c.panic;
  return {
    schemaVersion: 1,
    date: c.date,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'local',
    sleepHours: c.sleepHours,
    sleepQuality: null,
    mood: c.mood,
    anxietyAvg: c.anxietyAvg,
    anxietyPeak: c.anxietyPeak,
    anxietyNow: c.anxietyNow,
    panicCount: p.hadEpisode ? 1 : 0,
    episodes: p.hadEpisode
      ? [{
          place: p.place || undefined,
          sensation: p.sensation || undefined,
          fearedThought: p.fearedThought || undefined,
          peak: c.anxietyPeak ?? 0,
          beliefBefore: p.beliefPeak ?? undefined,
          beliefAfter: p.beliefAfter ?? undefined,
          avoided: p.avoidance || undefined,
          whatHelped: p.whatHelped || undefined,
        }]
      : [],
    caffeine: CAFFEINE[p.caffeine] ?? null,
    avoidance: p.avoidance ? true : null,
    approach: null,
    rumination: null,
    stress: null,
    timeStructuring: {
      wakingMinutes: Math.round(wakingHours(c.sleepHours) * 60),
      allocations,
    },
    egogram: answers.length
      ? { bankVersion: 1, rotationIndex: ((dayIndex(c.date) % 5) + 5) % 5, answers }
      : null,
    note: c.note || undefined,
  };
}

export const toReportCheckins = (list: DailyCheckIn[]): DailyCheckin[] =>
  [...list].sort((a, b) => a.date.localeCompare(b.date)).map(toReportCheckin);
