import { TIME_MODES, type DailyCheckin } from './types';
const esc = (v: unknown) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // formula-injection guard
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function checkinsToCsv(checkins: DailyCheckin[]): string {
  const head = ['date', 'sleep_hours', 'sleep_quality', 'mood', 'anxiety_avg', 'anxiety_peak', 'panic_count', 'caffeine', 'avoidance', 'approach',
    ...TIME_MODES.map((m) => `${m}_hours`), 'CP', 'NP', 'A', 'FC', 'AC', 'note'];
  const rows = [...checkins].sort((a, b) => a.date.localeCompare(b.date)).map((c) => {
    const egoVal = (s: string) => c.egogram?.answers.find((a) => a.state === s)?.value ?? '';
    return [c.date, c.sleepHours, c.sleepQuality, c.mood, c.anxietyAvg, c.anxietyPeak, c.panicCount, c.caffeine,
      c.avoidance, c.approach, ...TIME_MODES.map((m) => (c.timeStructuring ? +(c.timeStructuring.allocations[m] / 60).toFixed(2) : '')),
      egoVal('CP'), egoVal('NP'), egoVal('A'), egoVal('FC'), egoVal('AC'), c.note ?? ''].map(esc).join(',');
  });
  return [head.join(','), ...rows].join('\n');
}
export function downloadCsv(checkins: DailyCheckin[], filename = 'panic-support-checkins.csv') {
  const url = URL.createObjectURL(new Blob(['\ufeff' + checkinsToCsv(checkins)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
