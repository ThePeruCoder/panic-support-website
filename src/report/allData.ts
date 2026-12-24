/**
 * All-data report adapter: merges every existing user data source into
 * the report, not only daily check-ins — CBT thought records, quick
 * check-in notes, faith/gratitude notes, reflections, episode tracker,
 * sleep log, mood log and Drama Triangle practice reflections.
 * Pure functions; period filtering and honest denominators live here.
 * Keyword counts are simple word counts with honest wording — no AI,
 * no diagnosis.
 */
import type { Episode, FaithNote, MoodLog, Reflection, SleepLog, ThoughtRecord } from '../types';
import type { ReflectionEntry } from '../lib/dramaTriangle';

export type NoteKind = 'cbt' | 'quick' | 'faith' | 'reflection' | 'checkin';
export interface ReportNote {
  date: string; // YYYY-MM-DD local
  kind: NoteKind;
  title?: string;
  text: string;
  feelings?: string[];
  intensity?: number | null;
}
export interface ReportTrackerEpisode {
  date: string;
  intensity: number;
  symptoms: string[];
  context: string;
  afterwards: string;
  classification: string;
  minutesToNormal: number | null;
}
export interface AllReportData {
  notes: ReportNote[];
  trackerEpisodes: ReportTrackerEpisode[];
  sleepLogs: { date: string; hours: number; quality: string }[];
  moodLogs: { date: string; mood: string }[];
  drama: ReflectionEntry[];
}

export const emptyAllData = (): AllReportData => ({
  notes: [], trackerEpisodes: [], sleepLogs: [], moodLogs: [], drama: [],
});

export const dateKeyOf = (ms: number): string => {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const joinParts = (parts: [string, string | undefined][]): string =>
  parts.filter(([, v]) => v && v.trim()).map(([k, v]) => `${k}: ${v!.trim()}`).join(' · ');

export function thoughtRecordToNote(r: ThoughtRecord): ReportNote {
  const kind: NoteKind = r.entryMode === 'quick' ? 'quick' : 'cbt';
  const text = kind === 'quick'
    ? joinParts([['Situation', r.situation], ['Thought', r.automaticThought], ['Next', r.nextAction]])
    : joinParts([
        ['Situation', r.situation], ['Automatic thought', r.automaticThought],
        ['Evidence for', r.evidenceFor], ['Evidence against', r.evidenceAgainst],
        ['Alternative', r.alternativeThought], ['Balanced response', r.balancedResponse],
        ['Next action', r.nextAction],
      ]);
  return {
    date: dateKeyOf(r.createdAt), kind, text,
    feelings: r.feelings?.length ? r.feelings : undefined,
    intensity: typeof r.intensity === 'number' ? r.intensity : null,
  };
}

export function buildAllData(input: {
  thoughtRecords?: ThoughtRecord[];
  episodes?: Episode[];
  sleepLogs?: SleepLog[];
  moodLogs?: MoodLog[];
  faithNotes?: FaithNote[];
  reflections?: Reflection[];
  drama?: ReflectionEntry[];
}): AllReportData {
  const notes: ReportNote[] = [
    ...(input.thoughtRecords ?? []).map(thoughtRecordToNote),
    ...(input.faithNotes ?? []).map((n) => ({
      date: dateKeyOf(n.createdAt), kind: 'faith' as NoteKind, text: n.text,
    })),
    ...(input.reflections ?? []).map((n) => ({
      date: dateKeyOf(n.createdAt), kind: 'reflection' as NoteKind, text: n.text,
    })),
  ].filter((n) => n.text.trim()).sort((a, b) => a.date.localeCompare(b.date));
  return {
    notes,
    trackerEpisodes: (input.episodes ?? []).map((e) => ({
      date: dateKeyOf(e.createdAt), intensity: e.intensity,
      symptoms: e.symptoms ?? [], context: e.context ?? '',
      afterwards: e.afterwards ?? '', classification: e.classification,
      minutesToNormal: e.minutesToNormal ?? null,
    })).sort((a, b) => a.date.localeCompare(b.date)),
    sleepLogs: [...(input.sleepLogs ?? [])]
      .map((s) => ({ date: s.date, hours: s.hours, quality: s.quality }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    moodLogs: (input.moodLogs ?? [])
      .map((m) => ({ date: dateKeyOf(m.createdAt), mood: m.mood }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    drama: [...(input.drama ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/** Calendar-period filter (inclusive), same window as the report. */
export function filterAllData(data: AllReportData, start: string, end: string): AllReportData {
  const inP = (d: string) => d >= start && d <= end;
  return {
    notes: data.notes.filter((n) => inP(n.date)),
    trackerEpisodes: data.trackerEpisodes.filter((e) => inP(e.date)),
    sleepLogs: data.sleepLogs.filter((s) => inP(s.date)),
    moodLogs: data.moodLogs.filter((m) => inP(m.date)),
    drama: data.drama.filter((d) => inP(d.date)),
  };
}

export const hasAnyData = (d: AllReportData): boolean =>
  d.notes.length + d.trackerEpisodes.length + d.sleepLogs.length +
  d.moodLogs.length + d.drama.length > 0;

const STOP = new Set(('situation thought evidence alternative balanced response next action automatic ' +
  'the and for with that this from have has had was were are is it in on at to of a an i my me we you they he she ' +
  'ami amar amr tumi tar tara hoy hobe chilo ache nai na ki ke ko kore korbo jonne jonno theke diye niye ' +
  'আমি আমার তুমি তার তারা হয় হবে ছিল আছে নাই না কি কে করে জন্য থেকে দিয়ে নিয়ে').split(/\s+/));

/** Simple repeated-word counts across notes (honest, no interpretation). */
export function noteKeywords(notes: ReportNote[], top = 8): [string, number][] {
  const counts = new Map<string, number>();
  for (const n of notes) {
    const words = new Set(
      n.text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/)
        .filter((w) => w.length >= 4 && !STOP.has(w)),
    );
    words.forEach((w) => counts.set(w, (counts.get(w) ?? 0) + 1));
  }
  return [...counts.entries()].filter(([, v]) => v >= 2)
    .sort((a, b) => b[1] - a[1]).slice(0, top);
}

export function topCounts(values: string[], top = 5): [string, number][] {
  const counts = new Map<string, number>();
  values.filter(Boolean).forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, top);
}

export const mean = (xs: number[]): number | null =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
